import "server-only";
import { prisma } from "@/lib/db/prisma";

export async function getWorkspaceInvitations(workspaceId: string) {
  return prisma.invitation.findMany({
    where: { workspaceId, status: "PENDING" },
    include: { inviter: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getInvitationByTokenHash(tokenHash: string) {
  return prisma.invitation.findUnique({
    where: { tokenHash },
    include: { workspace: { select: { id: true, name: true, slug: true } } },
  });
}

export async function invitationRecipientHasAccount(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  return user !== null;
}
