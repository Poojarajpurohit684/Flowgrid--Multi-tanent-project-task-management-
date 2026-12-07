import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { ProjectWithStats } from "@/types";

export async function getWorkspaceProjects(
  workspaceId: string,
  opts: { q?: string; status?: string } = {}
): Promise<ProjectWithStats[]> {
  return prisma.project.findMany({
    where: {
      workspaceId,
      ...(opts.status ? { status: opts.status as "ACTIVE" | "COMPLETED" | "ARCHIVED" } : {}),
      ...(opts.q
        ? { OR: [{ name: { contains: opts.q, mode: "insensitive" } }, { description: { contains: opts.q, mode: "insensitive" } }] }
        : {}),
    },
    include: {
      createdBy: { select: { id: true, name: true } },
      _count: { select: { tasks: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getProjectById(projectId: string, workspaceId: string) {
  // Scoped read: project must belong to the given workspace or it returns null.
  return prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    include: {
      createdBy: { select: { id: true, name: true } },
      _count: { select: { tasks: true } },
    },
  });
}

export async function getProjectStats(projectId: string) {
  const groups = await prisma.task.groupBy({
    by: ["status", "priority"],
    where: { projectId },
    _count: { _all: true },
  });
  const byStatus = { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 } as Record<string, number>;
  const byPriority = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 } as Record<string, number>;
  let total = 0;
  for (const group of groups) {
    const count = group._count._all;
    byStatus[group.status] += count;
    byPriority[group.priority] += count;
    total += count;
  }
  return { total, byStatus, byPriority };
}

