import "server-only";
import { prisma } from "@/lib/db/prisma";
import type { TaskWithRelations, Page } from "@/types";
import type { TaskFilter } from "@/lib/validations";

function buildWhere(workspaceId: string, f: TaskFilter, userId: string) {
  return {
    project: { workspaceId },
    ...(f.q ? { title: { contains: f.q, mode: "insensitive" as const } } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.priority ? { priority: f.priority } : {}),
    ...(f.projectId ? { projectId: f.projectId } : {}),
    ...(f.assignee === "me"
      ? { assigneeId: userId }
      : f.assignee === "unassigned"
        ? { assigneeId: null }
        : f.assignee
          ? { assigneeId: f.assignee }
          : {}),
    ...(f.overdue === "true"
      ? { dueDate: { lt: new Date() }, status: { not: "DONE" as const } }
      : {}),
  };
}

/**
 * Workspace-scoped task list with cursor pagination.
 * Cursor = `${createdAtMs}:${id}` — stable and unique.
 * Cursor pagination is used for the default (newest) ordering; other sort
 * modes return the first page (take-limited, still unbounded-query safe).
 */
export async function getWorkspaceTasks(
  workspaceId: string,
  userId: string,
  filter: TaskFilter,
  take = 12
): Promise<Page<TaskWithRelations>> {
  const baseWhere = buildWhere(workspaceId, filter, userId);
  const orderBy =
    filter.sort === "dueDate"
      ? ([{ dueDate: "asc" as const }, { id: "asc" as const }])
      : filter.sort === "priority"
        ? ([{ priority: "asc" as const }, { createdAt: "desc" as const }])
        : filter.sort === "oldest"
          ? ([{ createdAt: "asc" as const }, { id: "asc" as const }])
          : filter.sort === "title"
            ? ([{ title: "asc" as const }])
            : ([{ createdAt: "desc" as const }, { id: "desc" as const }]);

  let cursorWhere: Record<string, unknown> | undefined;
  if (filter.cursor) {
    const [ts, id] = filter.cursor.split(":");
    if (ts && id) {
      const cDate = new Date(Number(ts));
      // Composite keyset bound for the default newest/oldest orders.
      if (!filter.sort || filter.sort === "newest") {
        cursorWhere = {
          OR: [
            { createdAt: { lt: cDate } },
            { createdAt: { equals: cDate }, id: { lt: id } },
          ],
        };
      } else if (filter.sort === "oldest") {
        cursorWhere = {
          OR: [
            { createdAt: { gt: cDate } },
            { createdAt: { equals: cDate }, id: { gt: id } },
          ],
        };
      }
    }
  }

  const tasks = await prisma.task.findMany({
    where: { AND: [baseWhere, ...(cursorWhere ? [cursorWhere] : [])] },
    orderBy,
    take: take + 1,
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      _count: { select: { comments: true } },
    },
  });

  const hasMore = tasks.length > take;
  const items = hasMore ? tasks.slice(0, take) : tasks;
  const last = items[items.length - 1];
  return {
    items,
    nextCursor:
      hasMore && last && (!filter.sort || filter.sort === "newest" || filter.sort === "oldest")
        ? `${new Date(last.createdAt).getTime()}:${last.id}`
        : null,
  };
}

export async function countWorkspaceTasks(workspaceId: string, filter: TaskFilter, userId: string) {
  return prisma.task.count({ where: buildWhere(workspaceId, filter, userId) });
}

/** Scoped read: task must belong to a project in the given workspace. */
export async function getTaskInWorkspace(taskId: string, workspaceId: string) {
  return prisma.task.findFirst({
    where: { id: taskId, project: { workspaceId } },
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
}

export async function getTaskComments(taskId: string) {
  return prisma.comment.findMany({
    where: { taskId },
    include: { author: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
}

/** My tasks across all projects of the workspace. */
export async function getMyTasks(workspaceId: string, userId: string): Promise<TaskWithRelations[]> {
  return prisma.task.findMany({
    where: { assigneeId: userId, project: { workspaceId }, status: { not: "DONE" } },
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      _count: { select: { comments: true } },
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    take: 10,
  });
}
