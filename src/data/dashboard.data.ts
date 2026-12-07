/**
 * dashboard.data.ts — all dashboard reads.
 * Every function takes an already-authorized workspaceId.
 * Components never call Prisma directly.
 *
 * Timezone note: all week-bucketing uses UTC (new Date() in a Node.js
 * environment returns UTC internally). We use date-fns without a timezone
 * adapter which also operates in local server time, which for a Node process
 * on a UTC server is UTC. This is documented here and consistent throughout.
 */
import "server-only";
import { prisma } from "@/lib/db/prisma";
import {
  startOfWeek, subWeeks, addWeeks, format,
  startOfToday, addDays,
} from "date-fns";

// ─── Helpers ──────────────────────────────────────────────────────────────

/**
 * Build the last `numWeeks` week-bucket keys in chronological order.
 * Weeks start on Monday. Exported so the unit test can mirror it exactly.
 */
export function buildWeekBuckets(numWeeks: number): { key: string; start: Date; end: Date }[] {
  const now   = new Date();
  const earliest = startOfWeek(subWeeks(now, numWeeks - 1), { weekStartsOn: 1 });
  return Array.from({ length: numWeeks }, (_, i) => {
    const start = addWeeks(earliest, i);
    const end   = addWeeks(start, 1);
    return { key: format(start, "MMM d"), start, end };
  });
}

// ─── Stats ────────────────────────────────────────────────────────────────

/**
 * All task counts come from ONE groupBy query + one overdue count.
 * No full table scans of task rows in JS.
 * Invariant: TODO + IN_PROGRESS + IN_REVIEW + DONE === totalTasks
 */
export async function getDashboardStats(workspaceId: string, userId: string) {
  const today = startOfToday();

  const [projectCount, memberCount, statusGroups, overdueCount, myTaskCount, priorityGroups] = await Promise.all([
    prisma.project.count({ where: { workspaceId } }),
    prisma.membership.count({ where: { workspaceId } }),
    prisma.task.groupBy({
      by: ["status"],
      where: { project: { workspaceId } },
      _count: { _all: true },
    }),
    prisma.task.count({
      where: {
        project: { workspaceId },
        status: { not: "DONE" },
        dueDate: { lt: today },
      },
    }),
    prisma.task.count({
      where: {
        project: { workspaceId },
        assigneeId: userId,
        status: { not: "DONE" },
      },
    }),
    prisma.task.groupBy({
      by: ["priority"],
      where: { project: { workspaceId } },
      _count: { _all: true },
    }),
  ]);

  // Map groupBy result; default every status to 0 so invariant always holds.
  const byStatus: Record<string, number> = { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };
  for (const row of statusGroups) {
    byStatus[row.status] = row._count._all;
  }
  const totalTasks = byStatus.TODO + byStatus.IN_PROGRESS + byStatus.IN_REVIEW + byStatus.DONE;

  const byPriority: Record<string, number> = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 };
  for (const row of priorityGroups) {
    byPriority[row.priority] = row._count._all;
  }

  return {
    totalProjects: projectCount,
    totalTasks,
    completed: byStatus.DONE,
    pending:    byStatus.TODO,
    inProgress: byStatus.IN_PROGRESS,
    inReview:   byStatus.IN_REVIEW,
    overdue:    overdueCount,
    members:    memberCount,
    myTasks:    myTaskCount,
    byStatus,
    byPriority,
  };
}

// ─── Weekly completions ───────────────────────────────────────────────────

/**
 * Returns exactly 8 weekly buckets (Mon–Sun) in chronological order.
 * Uses completedAt (set when status → DONE, cleared when moved out of DONE).
 * Buckets with zero completions are included with 0 — not dropped.
 */
export async function getWeeklyCompletion(workspaceId: string): Promise<{ week: string; completed: number }[]> {
  const buckets = buildWeekBuckets(8);
  const rangeStart = buckets[0].start;
  const rangeEnd   = buckets[buckets.length - 1].end;

  // Fetch only completedAt timestamps — no extra data loaded.
  const rows = await prisma.task.findMany({
    where: {
      project: { workspaceId },
      completedAt: { gte: rangeStart, lt: rangeEnd },
    },
    select: { completedAt: true },
  });

  // Map each completedAt to its week bucket key.
  const counts: Record<string, number> = Object.fromEntries(buckets.map((b) => [b.key, 0]));
  for (const { completedAt } of rows) {
    if (!completedAt) continue;
    const weekStart = startOfWeek(completedAt, { weekStartsOn: 1 });
    const key = format(weekStart, "MMM d");
    if (key in counts) counts[key]++;
  }

  return buckets.map(({ key }) => ({ week: key, completed: counts[key] }));
}

// ─── Project progress ─────────────────────────────────────────────────────

export async function getProjectProgress(workspaceId: string): Promise<
  { id: string; name: string; displayName: string; total: number; done: number; pct: number; updatedAt: Date }[]
> {
  const projects = await prisma.project.findMany({
    where: { workspaceId, status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      updatedAt: true,
      _count: { select: { tasks: true } },
      tasks: { select: { status: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 6,
  });

  return projects.map((p) => {
    const done  = p.tasks.filter((t) => t.status === "DONE").length;
    const total = p.tasks.length;
    const pct   = total > 0 ? Math.round((done / total) * 100) : 0;
    return {
      id: p.id,
      name: p.name,
      displayName: p.name.length > 24 ? p.name.slice(0, 24) + "…" : p.name,
      total,
      done,
      pct,
      updatedAt: p.updatedAt,
    };
  });
}

// ─── Upcoming deadlines (workspace-wide) ──────────────────────────────────

export async function getUpcomingDeadlines(workspaceId: string) {
  const today = startOfToday();
  const weekFromNow = addDays(today, 7);
  return prisma.task.findMany({
    where: {
      project: { workspaceId },
      status: { not: "DONE" },
      dueDate: { gte: today, lte: weekFromNow },
    },
    include: {
      project: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true } },
    },
    orderBy: { dueDate: "asc" },
    take: 5,
  });
}

// ─── Overdue tasks (workspace-wide) ──────────────────────────────────────

export async function getOverdueTasks(workspaceId: string) {
  const today = startOfToday();
  return prisma.task.findMany({
    where: {
      project: { workspaceId },
      status: { not: "DONE" },
      dueDate: { lt: today },
    },
    include: {
      project: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true } },
    },
    orderBy: { dueDate: "asc" }, // most overdue first
    take: 5,
  });
}

// ─── My tasks (current user only) ────────────────────────────────────────

export async function getMyDashboardTasks(workspaceId: string, userId: string) {
  return prisma.task.findMany({
    where: {
      project: { workspaceId },
      assigneeId: userId,
      status: { not: "DONE" },
    },
    include: {
      project: { select: { id: true, name: true, workspaceId: true } },
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      _count: { select: { comments: true } },
    },
    orderBy: [{ dueDate: "asc" }, { priority: "asc" }], // nulls last via Prisma default
    take: 5,
  });
}

// ─── Recent activity ──────────────────────────────────────────────────────

export async function getRecentActivity(workspaceId: string, take = 10) {
  return prisma.activity.findMany({
    where: { workspaceId },
    include: { actor: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take,
  });
}

// ─── Recent projects ──────────────────────────────────────────────────────

export async function getRecentProjects(workspaceId: string) {
  return prisma.project.findMany({
    where: { workspaceId },
    include: { _count: { select: { tasks: true } } },
    orderBy: { updatedAt: "desc" },
    take: 6,
  });
}
