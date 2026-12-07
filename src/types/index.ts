import type { Prisma } from "@prisma/client";

export type TaskWithRelations = Prisma.TaskGetPayload<{
  include: {
    project: { select: { id: true; name: true; workspaceId: true } };
    assignee: { select: { id: true; name: true; email: true } };
    createdBy: { select: { id: true; name: true } };
    _count: { select: { comments: true } };
  };
}>;

export type ProjectWithStats = Prisma.ProjectGetPayload<{
  include: {
    _count: { select: { tasks: true } };
    createdBy: { select: { id: true; name: true } };
  };
}>;

export type MemberWithUser = Prisma.MembershipGetPayload<{
  include: { user: { select: { id: true; name: true; email: true; image: true } } };
}>;

export type ActivityWithActor = Prisma.ActivityGetPayload<{
  include: { actor: { select: { id: true; name: true } } };
}>;

export type ActionResponse<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
