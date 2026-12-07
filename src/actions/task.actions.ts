"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { createTaskSchema, updateTaskSchema } from "@/lib/validations";
import { createActivity } from "@/lib/activity";
import { notify } from "@/lib/notify";
import type { ActionResponse } from "@/types";

const MEMBER_ROLES = ["OWNER", "ADMIN", "MEMBER"] as const;

interface TaskChanges {
  title?: string;
  description?: string | null;
  status?: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  assigneeId?: string | null;
  dueDate?: Date | null;
  completedAt?: Date | null;
}

export async function createTask(workspaceSlug: string, raw: unknown): Promise<ActionResponse<{ id: string }>> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...MEMBER_ROLES]);
  const result = createTaskSchema.safeParse(raw);
  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[]>;
    return { ok: false, error: "Validation failed", fieldErrors };
  }
  const { title, description, projectId, assigneeId, priority, dueDate } = result.data;

  // Project must belong to the caller's workspace (prevents cross-tenant injection).
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId: workspace.id } });
  if (!project) return { ok: false, error: "Project not found in this workspace" };

  // Assignee must be a member of the same workspace.
  if (assigneeId) {
    const isMember = await prisma.membership.findUnique({
      where: { userId_workspaceId: { userId: assigneeId, workspaceId: workspace.id } },
    });
    if (!isMember) return { ok: false, error: "Assignee is not a member of this workspace" };
  }

  const task = await prisma.$transaction(async (tx) => {
    const t = await tx.task.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        projectId,
        priority,
        assigneeId: assigneeId ?? null,
        dueDate: dueDate ? new Date(dueDate) : null,
        createdById: user.id,
      },
    });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "created task",
      entityType: "task",
      entityId: t.id,
      entityName: t.title,
      metadata: { projectId },
    });
    if (assigneeId && assigneeId !== user.id) {
      await createActivity(tx, {
        workspaceId: workspace.id,
        actorId: user.id,
        action: "assigned task",
        entityType: "task",
        entityId: t.id,
        entityName: t.title,
        metadata: { assigneeId },
      });
      await notify(tx, {
        userId: assigneeId,
        type: "TASK_ASSIGNED",
        title: `You were assigned a task`,
        message: `${t.title}`,
        link: `/w/${workspaceSlug}/tasks/${t.id}`,
        workspaceId: workspace.id,
      });
    }
    return t;
  });

  revalidatePath(`/w/${workspaceSlug}/tasks`);
  revalidatePath(`/w/${workspaceSlug}/board`);
  revalidatePath(`/w/${workspaceSlug}/projects/${projectId}`);
  revalidatePath(`/w/${workspaceSlug}`);
  return { ok: true, data: { id: task.id } };
}

export async function updateTask(
  workspaceSlug: string,
  taskId: string,
  raw: unknown
): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...MEMBER_ROLES]);
  const result = updateTaskSchema.safeParse(raw);
  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[]>;
    return { ok: false, error: "Validation failed", fieldErrors };
  }

  // Task must belong to a project in the caller's workspace.
  const task = await prisma.task.findFirst({
    where: { id: taskId, project: { workspaceId: workspace.id } },
  });
  if (!task) return { ok: false, error: "Task not found in this workspace" };

  const changes: TaskChanges = {};
  if (result.data.title !== undefined) changes.title = result.data.title.trim();
  if (result.data.description !== undefined) changes.description = result.data.description?.trim() || null;
  if (result.data.status !== undefined) changes.status = result.data.status;
  if (result.data.priority !== undefined) changes.priority = result.data.priority;
  if (result.data.dueDate !== undefined) changes.dueDate = result.data.dueDate ? new Date(result.data.dueDate) : null;
  if (result.data.assigneeId !== undefined) changes.assigneeId = result.data.assigneeId;

  // Maintain completedAt: set when moving TO done, clear when moving OUT of done.
  const completedAtChange: { completedAt?: Date | null } = {};
  if (result.data.status !== undefined && result.data.status !== task.status) {
    if (result.data.status === "DONE") completedAtChange.completedAt = new Date();
    else if (task.status === "DONE")   completedAtChange.completedAt = null;
  }

  if (changes.assigneeId) {
    const isMember = await prisma.membership.findUnique({
      where: { userId_workspaceId: { userId: changes.assigneeId, workspaceId: workspace.id } },
    });
    if (!isMember) return { ok: false, error: "Assignee is not a member of this workspace" };
  }

  await prisma.$transaction(async (tx) => {
    await tx.task.update({ where: { id: taskId }, data: { ...changes, ...completedAtChange } });

    if (changes.status && changes.status !== task.status) {
      await createActivity(tx, {
        workspaceId: workspace.id,
        actorId: user.id,
        action: `moved task from ${task.status} to ${changes.status}`,
        entityType: "task",
        entityId: taskId,
        entityName: changes.title ?? task.title,
        metadata: { from: task.status, to: changes.status },
      });
    }
    if (changes.assigneeId !== undefined && changes.assigneeId !== task.assigneeId) {
      await createActivity(tx, {
        workspaceId: workspace.id,
        actorId: user.id,
        action: "assigned task",
        entityType: "task",
        entityId: taskId,
        entityName: changes.title ?? task.title,
        metadata: { assigneeId: changes.assigneeId ?? null },
      });
      if (changes.assigneeId && changes.assigneeId !== user.id) {
        await notify(tx, {
          userId: changes.assigneeId,
          type: "TASK_ASSIGNED",
          title: `You were assigned a task`,
          message: changes.title ?? task.title,
          link: `/w/${workspaceSlug}/tasks/${taskId}`,
          workspaceId: workspace.id,
        });
      }
    }
    if (changes.title || changes.description !== undefined || changes.priority) {
      await createActivity(tx, {
        workspaceId: workspace.id,
        actorId: user.id,
        action: "updated task",
        entityType: "task",
        entityId: taskId,
        entityName: changes.title ?? task.title,
      });
    }
  });

  revalidatePath(`/w/${workspaceSlug}/tasks`);
  revalidatePath(`/w/${workspaceSlug}/board`);
  revalidatePath(`/w/${workspaceSlug}/tasks/${taskId}`);
  revalidatePath(`/w/${workspaceSlug}/projects/${task.projectId}`);
  revalidatePath(`/w/${workspaceSlug}`);
  return { ok: true };
}

/** Kanban drag & drop: move a task to a new status column. */
export async function moveTask(
  workspaceSlug: string,
  taskId: string,
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE"
): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...MEMBER_ROLES]);

  const task = await prisma.task.findFirst({
    where: { id: taskId, project: { workspaceId: workspace.id } },
  });
  if (!task) return { ok: false, error: "Task not found in this workspace" };
  if (task.status === status) return { ok: true };

  // Maintain completedAt
  const completedAtChange = status === "DONE"
    ? { completedAt: new Date() }
    : task.status === "DONE"
      ? { completedAt: null }
      : {};

  await prisma.$transaction(async (tx) => {
    await tx.task.update({ where: { id: taskId }, data: { status, ...completedAtChange } });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: `moved task from ${task.status} to ${status}`,
      entityType: "task",
      entityId: taskId,
      entityName: task.title,
      metadata: { from: task.status, to: status },
    });
  });

  revalidatePath(`/w/${workspaceSlug}/board`);
  revalidatePath(`/w/${workspaceSlug}/tasks`);
  revalidatePath(`/w/${workspaceSlug}`);
  return { ok: true };
}

export async function deleteTask(workspaceSlug: string, taskId: string): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...MEMBER_ROLES]);

  const task = await prisma.task.findFirst({
    where: { id: taskId, project: { workspaceId: workspace.id } },
  });
  if (!task) return { ok: false, error: "Task not found in this workspace" };

  await prisma.$transaction(async (tx) => {
    await tx.task.delete({ where: { id: taskId } });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "deleted task",
      entityType: "task",
      entityId: taskId,
      entityName: task.title,
    });
  });

  revalidatePath(`/w/${workspaceSlug}/tasks`);
  revalidatePath(`/w/${workspaceSlug}/board`);
  revalidatePath(`/w/${workspaceSlug}/projects/${task.projectId}`);
  revalidatePath(`/w/${workspaceSlug}`);
  return { ok: true };
}
