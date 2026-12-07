import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getWorkspaceTasks, countWorkspaceTasks } from "@/data/task.data";
import { getWorkspaceProjects } from "@/data/project.data";
import { getMembersForSelect } from "@/data/workspace.data";
import { taskFilterSchema } from "@/lib/validations";
import { TaskFilters } from "@/components/tasks/task-filters";
import { TasksTable } from "@/components/tasks/tasks-table";

export const metadata = { title: "My Tasks" };

export default async function TasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const filter = taskFilterSchema.parse({
    q: typeof sp.q === "string" ? sp.q : undefined,
    status: typeof sp.status === "string" ? sp.status : undefined,
    priority: typeof sp.priority === "string" ? sp.priority : undefined,
    assignee: typeof sp.assignee === "string" ? sp.assignee : undefined,
    projectId: typeof sp.projectId === "string" ? sp.projectId : undefined,
    overdue: typeof sp.overdue === "string" ? sp.overdue : undefined,
    sort: typeof sp.sort === "string" ? sp.sort : undefined,
    cursor: typeof sp.cursor === "string" ? sp.cursor : undefined,
  });

  const { workspace, user } = await requireWorkspaceBySlug(slug);
  const [page, total, projects, members] = await Promise.all([
    getWorkspaceTasks(workspace.id, user.id, filter),
    countWorkspaceTasks(workspace.id, filter, user.id),
    getWorkspaceProjects(workspace.id),
    getMembersForSelect(workspace.id),
  ]);

  const serialize = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold md:text-2xl">Tasks</h2>
        <p className="text-sm text-slate-500">Search, filter, and manage every task in the workspace</p>
      </div>

      <TaskFilters
        members={members.map((m) => ({ id: m.user.id, name: m.user.name }))}
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
        currentUserId={user.id}
      />

      <TasksTable
        key={JSON.stringify(filter)}
        slug={slug}
        tasks={serialize(page.items)}
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
        members={members.map((m) => ({ id: m.user.id, name: m.user.name }))}
        nextCursor={page.nextCursor}
        totalCount={total}
      />
    </div>
  );
}
