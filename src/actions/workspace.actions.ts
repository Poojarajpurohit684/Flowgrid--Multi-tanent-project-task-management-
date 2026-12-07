"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireUser, requireWorkspaceBySlug, requireWorkspaceRole } from "@/lib/auth/guards";
import { createWorkspaceSchema, updateWorkspaceSchema, changeRoleSchema } from "@/lib/validations";
import { createActivity } from "@/lib/activity";
import { slugify } from "@/lib/utils";
import type { ActionResponse } from "@/types";

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base);
  let attempt = 0;
  while (attempt < 10) {
    const existing = await prisma.workspace.findUnique({ where: { slug } });
    if (!existing) return slug;
    attempt++;
    slug = `${slugify(base)}-${attempt}`;
  }
  return `${slugify(base)}-${Date.now()}`;
}

export async function createWorkspace(raw: unknown): Promise<ActionResponse<{ slug: string }>> {
  const user = await requireUser();
  const result = createWorkspaceSchema.safeParse(raw);
  if (!result.success) return { ok: false, error: "Validation failed" };
  const { name } = result.data;

  const slug = await uniqueSlug(name);
  const workspace = await prisma.$transaction(async (tx) => {
    const ws = await tx.workspace.create({
      data: { name: name.trim(), slug, ownerId: user.id },
    });
    await tx.membership.create({ data: { userId: user.id, workspaceId: ws.id, role: "OWNER" } });
    await createActivity(tx, {
      workspaceId: ws.id,
      actorId: user.id,
      action: "created workspace",
      entityType: "workspace",
      entityId: ws.id,
      entityName: ws.name,
    });
    return ws;
  });

  revalidatePath("/");
  return { ok: true, data: { slug: workspace.slug } };
}

export async function updateWorkspace(slug: string, raw: unknown): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(slug, ["OWNER", "ADMIN"]);
  const result = updateWorkspaceSchema.safeParse(raw);
  if (!result.success) return { ok: false, error: "Validation failed" };

  await prisma.$transaction(async (tx) => {
    await tx.workspace.update({ where: { id: workspace.id }, data: { name: result.data.name.trim() } });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "updated workspace",
      entityType: "workspace",
      entityId: workspace.id,
      entityName: result.data.name.trim(),
    });
  });

  revalidatePath(`/w/${slug}`);
  return { ok: true };
}

export async function deleteWorkspace(slug: string): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(slug, ["OWNER"]);
  if (workspace.ownerId !== user.id) return { ok: false, error: "Only the workspace owner can delete it" };

  await prisma.workspace.delete({ where: { id: workspace.id } });
  revalidatePath("/");
  return { ok: true };
}

export async function removeMember(workspaceSlug: string, memberId: string): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, ["OWNER", "ADMIN"]);
  const target = await prisma.membership.findUnique({
    where: { id: memberId },
    include: { user: { select: { id: true, name: true } } },
  });
  if (!target || target.workspaceId !== workspace.id) return { ok: false, error: "Member not found" };
  if (target.role === "OWNER") return { ok: false, error: "Cannot remove the workspace owner" };
  if (target.userId === user.id) return { ok: false, error: "Cannot remove yourself" };

  await prisma.$transaction(async (tx) => {
    await tx.membership.delete({ where: { id: memberId } });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "removed member",
      entityType: "user",
      entityId: target.userId,
      entityName: target.user.name,
    });
  });

  revalidatePath(`/w/${workspaceSlug}/members`);
  return { ok: true };
}

export async function changeMemberRole(workspaceSlug: string, raw: unknown): Promise<ActionResponse> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, ["OWNER"]);
  const result = changeRoleSchema.safeParse(raw);
  if (!result.success) return { ok: false, error: "Validation failed" };
  const { memberId, role } = result.data;

  const target = await prisma.membership.findUnique({
    where: { id: memberId },
    include: { user: { select: { id: true, name: true } } },
  });
  if (!target || target.workspaceId !== workspace.id) return { ok: false, error: "Member not found" };
  if (target.role === "OWNER") return { ok: false, error: "Cannot change the owner's role" };
  if (target.userId === user.id) return { ok: false, error: "Cannot change your own role" };

  await prisma.$transaction(async (tx) => {
    await tx.membership.update({ where: { id: memberId }, data: { role } });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: `changed role to ${role}`,
      entityType: "user",
      entityId: target.userId,
      entityName: target.user.name,
      metadata: { role },
    });
  });

  revalidatePath(`/w/${workspaceSlug}/members`);
  return { ok: true };
}
