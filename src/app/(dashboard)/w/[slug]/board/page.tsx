import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getWorkspaceTasks } from "@/data/task.data";
import { getWorkspaceProjects } from "@/data/project.data";
import { getMembersForSelect } from "@/data/workspace.data";
import { KanbanBoard } from "@/components/board/kanban-board";

export const metadata = { title: "Board" };

export default async function BoardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { workspace, user } = await requireWorkspaceBySlug(slug);
  const [taskPage, projects, members] = await Promise.all([
    getWorkspaceTasks(workspace.id, user.id, { sort: "newest" }, 50),
    getWorkspaceProjects(workspace.id),
    getMembersForSelect(workspace.id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold md:text-2xl">Kanban Board</h2>
        <p className="text-sm text-slate-500">Drag tasks between columns to update their status</p>
      </div>
      <KanbanBoard
        slug={slug}
        tasks={JSON.parse(JSON.stringify(taskPage.items))}
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
        members={members.map((m) => ({ id: m.user.id, name: m.user.name }))}
        nextCursor={taskPage.nextCursor}
      />
    </div>
  );
}
