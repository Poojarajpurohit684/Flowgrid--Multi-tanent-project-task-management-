import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getDashboardStats, getWeeklyCompletion, getProjectProgress, getUpcomingDeadlines, getRecentProjects } from "@/data/dashboard.data";
import { getWorkspaceActivity } from "@/data/workspace.data";
import { getMyTasks } from "@/data/task.data";
import { StatCards } from "@/components/dashboard/stat-cards";
import { DashboardCharts } from "@/components/dashboard/charts";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { MyTasksList } from "@/components/dashboard/my-tasks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge, PriorityBadge, DueDateBadge } from "@/components/shared/status";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { CalendarClock, FolderKanban } from "lucide-react";

export default async function WorkspaceDashboard({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { workspace, user } = await requireWorkspaceBySlug((await params).slug);
  const [stats, weekly, progress, deadlines, recentProjects, activity, myTasks] = await Promise.all([
    getDashboardStats(workspace.id, user.id),
    getWeeklyCompletion(workspace.id),
    getProjectProgress(workspace.id),
    getUpcomingDeadlines(workspace.id),
    getRecentProjects(workspace.id),
    getWorkspaceActivity(workspace.id, 8),
    getMyTasks(workspace.id, user.id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold md:text-2xl">{workspace.name} Dashboard</h2>
        <p className="text-sm text-slate-500">Overview of your workspace activity</p>
      </div>

      <StatCards
        totalProjects={stats.totalProjects}
        totalTasks={stats.totalTasks}
        completed={stats.completed}
        pending={stats.pending}
        inProgress={stats.inProgress}
        overdue={stats.overdue}
        members={stats.members}
      />

      <DashboardCharts
        byStatus={stats.byStatus}
        byPriority={stats.byPriority}
        weekly={weekly}
        progress={progress}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <MyTasksList tasks={myTasks} slug={workspace.slug} />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="h-4 w-4 text-brand-600" /> Upcoming deadlines
              </CardTitle>
            </CardHeader>
            <CardContent>
              {deadlines.length === 0 ? (
                <p className="py-4 text-sm text-slate-500">No tasks due in the next 7 days.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {deadlines.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 py-2.5">
                      <span className="min-w-0 flex-1">
                        <Link href={`/w/${workspace.slug}/tasks/${t.id}`} className="block truncate text-sm font-medium hover:underline">
                          {t.title}
                        </Link>
                        <span className="text-xs text-slate-500">{t.project.name}</span>
                      </span>
                      <DueDateBadge dueDate={t.dueDate} status={t.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FolderKanban className="h-4 w-4 text-brand-600" /> Recently updated projects
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentProjects.length === 0 ? (
                <p className="py-4 text-sm text-slate-500">No projects yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentProjects.map((p) => (
                    <li key={p.id} className="flex items-center justify-between py-2.5">
                      <Link href={`/w/${workspace.slug}/projects/${p.id}`} className="text-sm font-medium hover:underline">
                        {p.name}
                      </Link>
                      <span className="text-xs text-slate-500">{p._count.tasks} tasks · {formatDate(p.updatedAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={activity} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
