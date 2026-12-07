import Link from "next/link";
import { notFound } from "next/navigation";
import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getTaskInWorkspace, getTaskComments } from "@/data/task.data";
import { getMembersForSelect } from "@/data/workspace.data";
import { getWorkspaceProjects } from "@/data/project.data";
import { TaskDetail } from "@/components/tasks/task-detail";
import { ArrowLeft } from "lucide-react";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const { workspace, user } = await requireWorkspaceBySlug(slug);

  const task = await getTaskInWorkspace(id, workspace.id);
  if (!task) notFound();

  const [comments, members, projects] = await Promise.all([
    getTaskComments(id),
    getMembersForSelect(workspace.id),
    getWorkspaceProjects(workspace.id),
  ]);

  return (
    <div className="space-y-6">
      <Link
        href={`/w/${slug}/tasks`}
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" /> Back to tasks
      </Link>
      <TaskDetail
        slug={slug}
        task={JSON.parse(JSON.stringify(task))}
        comments={JSON.parse(JSON.stringify(comments))}
        members={members.map((m) => ({ id: m.user.id, name: m.user.name }))}
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
        currentUserId={user.id}
      />
    </div>
  );
}
