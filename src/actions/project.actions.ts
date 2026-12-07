"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { createProjectSchema, updateProjectSchema } from "@/lib/validations";
import { createActivity } from "@/lib/activity";
import type { ActionResponse } from "@/types";

const PROJECT_ROLES = ["OWNER", "ADMIN"] as const;

export async function createProject(workspaceSlug: string, raw: unknown): Promise<ActionResponse<{ id: string }>> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...PROJECT_ROLES]);
  const result = createProjectSchema.safeParse(raw);
  if (!result.success) return { ok: false, error: "Validation failed" };

  const project = await prisma.$transaction(async (tx) => {
    const p = await tx.project.create({
      data: {
        name: result.data.name.trim(),
        description: result.data.description?.trim() || null,
        workspaceId: workspace.id,
        createdById: user.id,
      },
    });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "created project",
      entityType: "project",
      entityId: p.id,
      entityName: p.name,
    });
    return p;
  });

  revalidatePath(`/w/${workspaceSlug}/projects`);
  revalidatePath(`/w/${workspaceSlug}`);
  return { ok: true, data: { id: project.id } };
}

export async function updateProject(
  workspaceSlug: string,
  projectId: string,
  raw: unknown
): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...PROJECT_ROLES]);
  const result = updateProjectSchema.safeParse(raw);
  if (!result.success) return { ok: false, error: "Validation failed" };

  // Ownership check: project must belong to the caller's workspace.
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId: workspace.id } });
  if (!project) return { ok: false, error: "Project not found" };

  await prisma.$transaction(async (tx) => {
    await tx.project.update({
      where: { id: projectId },
      data: {
        name: result.data.name.trim(),
        description: result.data.description?.trim() || null,
        status: result.data.status,
      },
    });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "updated project",
      entityType: "project",
      entityId: projectId,
      entityName: result.data.name.trim(),
    });
  });

  revalidatePath(`/w/${workspaceSlug}/projects`);
  revalidatePath(`/w/${workspaceSlug}/projects/${projectId}`);
  return { ok: true };
}

export async function deleteProject(workspaceSlug: string, projectId: string): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...PROJECT_ROLES]);

  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId: workspace.id } });
  if (!project) return { ok: false, error: "Project not found" };

  await prisma.$transaction(async (tx) => {
    await tx.project.delete({ where: { id: projectId } });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "deleted project",
      entityType: "project",
      entityId: projectId,
      entityName: project.name,
    });
  });

  revalidatePath(`/w/${workspaceSlug}/projects`);
  revalidatePath(`/w/${workspaceSlug}`);
  return { ok: true };
}
