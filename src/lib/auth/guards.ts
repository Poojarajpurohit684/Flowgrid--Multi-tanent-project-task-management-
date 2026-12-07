import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import type { Role } from "@prisma/client";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

/** Get the authenticated user, or null. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return null;
  return {
    id: session.user.id,
    name: session.user.name ?? "",
    email: session.user.email,
  };
});

/** Require an authenticated user; redirects to /login when absent. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export class AuthorizationError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.status = status;
  }
}

export const ROLE_LEVEL: Record<Role, number> = { MEMBER: 1, ADMIN: 2, OWNER: 3 };

/**
 * The core multi-tenancy gate.
 * 1. authenticates, 2. loads membership, 3. checks role.
 * The workspaceId always comes from the server-side slug lookup — never the client.
 */
export const requireWorkspaceRole = cache(
  async (workspaceId: string, allowedRoles: Role[]) => {
    const user = await getSessionUser();
    if (!user) throw new AuthorizationError("Not authenticated", 401);

    const membership = await prisma.membership.findUnique({
      where: { userId_workspaceId: { userId: user.id, workspaceId } },
      include: { workspace: { select: { id: true, name: true, slug: true, ownerId: true } } },
    });
    if (!membership) throw new AuthorizationError("You are not a member of this workspace", 403);

    if (!allowedRoles.includes(membership.role)) {
      throw new AuthorizationError("Insufficient permissions for this action", 403);
    }

    return {
      user,
      membership,
      workspace: membership.workspace,
    };
  }
);

/** Resolve a workspace by slug and require the user to be a member of ANY role. */
export async function requireWorkspaceBySlug(slug: string, allowedRoles?: Role[]) {
  const workspace = await prisma.workspace.findUnique({ where: { slug } });
  if (!workspace) throw new AuthorizationError("Workspace not found", 404);
  const ctx = await requireWorkspaceRole(workspace.id, allowedRoles ?? ["OWNER", "ADMIN", "MEMBER"]);
  return { ...ctx, workspace };
}
