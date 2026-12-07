"use server";

import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { prisma } from "@/lib/db/prisma";
import { requireWorkspaceBySlug, requireUser } from "@/lib/auth/guards";
import { inviteSchema } from "@/lib/validations";
import { createActivity } from "@/lib/activity";
import { notify } from "@/lib/notify";
import type { ActionResponse } from "@/types";

const INVITE_ROLES = ["OWNER", "ADMIN"] as const;
const INVITE_EXPIRY_DAYS = 7;

export async function createInvitation(
  workspaceSlug: string,
  raw: unknown
): Promise<ActionResponse<{ url: string }>> {
  const { user, workspace } = await requireWorkspaceBySlug(workspaceSlug, [...INVITE_ROLES]);
  const result = inviteSchema.safeParse(raw);
  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[]>;
    return { ok: false, error: "Validation failed", fieldErrors };
  }
  const { email, role } = result.data;
  const normalizedEmail = email.toLowerCase().trim();

  // Already a member?
  const member = await prisma.membership.findFirst({
    where: { workspaceId: workspace.id, user: { email: normalizedEmail } },
  });
  if (member) {
    return { ok: false, error: "This user is already a member of the workspace", fieldErrors: { email: ["Already a member"] } };
  }

  // Prevent duplicate active invitations.
  const active = await prisma.invitation.findFirst({
    where: { workspaceId: workspace.id, email: normalizedEmail, status: "PENDING" },
  });
  if (active) {
    return { ok: false, error: "An active invitation for this email already exists", fieldErrors: { email: ["Already invited"] } };
  }

  // Generate a secure token; store only its hash.
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  await prisma.$transaction(async (tx) => {
    // Invalidate any older invitations for this email.
    await tx.invitation.updateMany({
      where: { workspaceId: workspace.id, email: normalizedEmail, status: "PENDING" },
      data: { status: "EXPIRED" },
    });
    await tx.invitation.create({
      data: {
        email: normalizedEmail,
        role,
        tokenHash,
        workspaceId: workspace.id,
        inviterId: user.id,
        expiresAt: new Date(Date.now() + INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000),
      },
    });
    await createActivity(tx, {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "invited member",
      entityType: "invitation",
      entityName: normalizedEmail,
      metadata: { role },
    });
    // If the invitee already has an account, notify them in-app.
    const existingUser = await tx.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } });
    if (existingUser) {
      await notify(tx, {
        userId: existingUser.id,
        type: "INVITATION",
        title: `You were invited to join ${workspace.name}`,
        message: `${user.name} invited you as ${role.toLowerCase()}.`,
        link: `/invite/${token}`,
        workspaceId: workspace.id,
      });
    }
  });

  revalidatePath(`/w/${workspaceSlug}/members`);
  const url = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/invite/${token}`;
  return { ok: true, data: { url } };
}

export async function revokeInvitation(workspaceSlug: string, invitationId: string): Promise<ActionResponse> {
  const { workspace } = await requireWorkspaceBySlug(workspaceSlug, [...INVITE_ROLES]);
  const invitation = await prisma.invitation.findFirst({
    where: { id: invitationId, workspaceId: workspace.id },
  });
  if (!invitation) return { ok: false, error: "Invitation not found" };
  await prisma.invitation.update({ where: { id: invitationId }, data: { status: "REVOKED" } });
  revalidatePath(`/w/${workspaceSlug}/members`);
  return { ok: true };
}

/**
 * Accept an invitation. The token is the sole source of truth for
 * workspace, role and intended email — nothing is taken from the client.
 */
export async function acceptInvitation(token: string): Promise<ActionResponse<{ slug: string; name: string }>> {
  const user = await requireUser();
  if (!token) return { ok: false, error: "Missing invitation token" };

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash },
    include: { workspace: { select: { id: true, name: true, slug: true } } },
  });
  if (!invitation || invitation.status !== "PENDING") {
    return { ok: false, error: "This invitation is no longer valid" };
  }
  if (invitation.expiresAt.getTime() < Date.now()) {
    await prisma.invitation.update({ where: { id: invitation.id }, data: { status: "EXPIRED" } });
    return { ok: false, error: "This invitation has expired" };
  }
  // The authenticated user's email must match the intended recipient.
  if (invitation.email !== user.email.toLowerCase()) {
    return { ok: false, error: "This invitation was sent to a different email address" };
  }

  await prisma.$transaction(async (tx) => {
    await tx.membership.upsert({
      where: { userId_workspaceId: { userId: user.id, workspaceId: invitation.workspaceId } },
      create: { userId: user.id, workspaceId: invitation.workspaceId, role: invitation.role },
      update: { role: invitation.role },
    });
    await tx.invitation.update({ where: { id: invitation.id }, data: { status: "ACCEPTED" } });
    await createActivity(tx, {
      workspaceId: invitation.workspaceId,
      actorId: user.id,
      action: "joined workspace",
      entityType: "membership",
      entityName: invitation.workspace.name,
      metadata: { role: invitation.role },
    });
  });

  return { ok: true, data: { slug: invitation.workspace.slug, name: invitation.workspace.name } };
}
