"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { createCommentSchema, updateCommentSchema } from "@/lib/validations";
import { createActivity } from "@/lib/activity";
import { notify } from "@/lib/notify";
import type { ActionResponse } from "@/types";

const MEMBER_ROLES = ["OWNER", "ADMIN", "MEMBER"] as const;

/** Loads a task and asserts it lives in the given workspace. */
async function getScopedTask(taskId: string, workspaceId: string) {
  return prisma.task.findFirst({
    where: { id: taskId, project: { workspaceId } },
  });
}

export async function createComment(workspaceSlug: string, raw: unknown): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...MEMBER_ROLES]);
  const result = createCommentSchema.safeParse(raw);
  if (!result.success) return { ok: false, error: "Validation failed" };

  const task = await getScopedTask(result.data.taskId, workspace.id);
  if (!task) return { ok: false, error: "Task not found in this workspace" };

  await prisma.$transaction(async (tx) => {
    await tx.comment.create({
      data: { taskId: task.id, authorId: user.id, content: result.data.content.trim() },
    });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "added comment",
      entityType: "task",
      entityId: task.id,
      entityName: task.title,
    });

    // Notify the task creator and assignee (skip the commenter).
    const recipients = new Set<string>();
    if (task.createdById && task.createdById !== user.id) recipients.add(task.createdById);
    if (task.assigneeId && task.assigneeId !== user.id) recipients.add(task.assigneeId);
    for (const recipientId of recipients) {
      await notify(tx, {
        userId: recipientId,
        type: "COMMENT",
        title: `New comment on "${task.title}"`,
        message: result.data.content.trim(),
        link: `/w/${workspaceSlug}/tasks/${task.id}`,
        workspaceId: workspace.id,
      });
    }
  });

  revalidatePath(`/w/${workspaceSlug}/tasks/${task.id}`);
  return { ok: true };
}

export async function updateComment(
  workspaceSlug: string,
  commentId: string,
  raw: unknown
): Promise<ActionResponse> {
  const { user, workspace, membership } = await requireWorkspaceBySlug(workspaceSlug, [...MEMBER_ROLES]);
  const result = updateCommentSchema.safeParse(raw);
  if (!result.success) return { ok: false, error: "Validation failed" };

  const comment = await prisma.comment.findFirst({
    where: { id: commentId, task: { project: { workspaceId: workspace.id } } },
    include: { task: true },
  });
  if (!comment) return { ok: false, error: "Comment not found" };

  const isModerator = membership.role !== "MEMBER";
  if (comment.authorId !== user.id && !isModerator) {
    return { ok: false, error: "You can only edit your own comments" };
  }

  await prisma.comment.update({ where: { id: commentId }, data: { content: result.data.content.trim() } });
  revalidatePath(`/w/${workspaceSlug}/tasks/${comment.taskId}`);
  return { ok: true };
}

export async function deleteComment(workspaceSlug: string, commentId: string): Promise<ActionResponse> {
  const { user, workspace, membership } = await requireWorkspaceBySlug(workspaceSlug, [...MEMBER_ROLES]);

  const comment = await prisma.comment.findFirst({
    where: { id: commentId, task: { project: { workspaceId: workspace.id } } },
    include: { task: true },
  });
  if (!comment) return { ok: false, error: "Comment not found" };

  const isModerator = membership.role !== "MEMBER";
  if (comment.authorId !== user.id && !isModerator) {
    return { ok: false, error: "You can only delete your own comments" };
  }

  await prisma.comment.delete({ where: { id: commentId } });
  revalidatePath(`/w/${workspaceSlug}/tasks/${comment.taskId}`);
  return { ok: true };
}
