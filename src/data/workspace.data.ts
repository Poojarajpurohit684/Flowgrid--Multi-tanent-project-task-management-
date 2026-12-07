import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { MemberWithUser, ActivityWithActor } from "@/types";

/** All workspaces of a user with membership role. */
export async function getUserWorkspaces(userId: string) {
  return prisma.membership.findMany({
    where: { userId },
    include: {
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
          _count: { select: { memberships: true, projects: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function getWorkspaceBySlug(slug: string) {
  return prisma.workspace.findUnique({ where: { slug } });
}

export async function getWorkspaceMembers(workspaceId: string): Promise<MemberWithUser[]> {
  return prisma.membership.findMany({
    where: { workspaceId },
    include: { user: { select: { id: true, name: true, email: true, image: true } } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
}

export async function getWorkspaceActivity(
  workspaceId: string,
  take = 20,
  cursor?: string
): Promise<ActivityWithActor[]> {
  return prisma.activity.findMany({
    where: { workspaceId },
    include: { actor: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
}

export async function getMembersForSelect(workspaceId: string) {
  return prisma.membership.findMany({
    where: { workspaceId },
    select: {
      role: true,
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { user: { name: "asc" } },
  });
}
