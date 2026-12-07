import Link from "next/link";
import { notFound } from "next/navigation";
import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getProjectById, getProjectStats } from "@/data/project.data";
import { getWorkspaceTasks } from "@/data/task.data";
import { taskFilterSchema } from "@/lib/validations";
import { getMembersForSelect } from "@/data/workspace.data";
import { getWorkspaceProjects } from "@/data/project.data";
import { ProjectDetail } from "@/components/projects/project-detail";
import { ArrowLeft } from "lucide-react";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const { workspace, user } = await requireWorkspaceBySlug(slug);

  const project = await getProjectById(id, workspace.id);
  if (!project) notFound();

  const [stats, taskPage, members, allProjects] = await Promise.all([
    getProjectStats(id),
    getWorkspaceTasks(workspace.id, user.id, taskFilterSchema.parse({ projectId: id }), 12),
    getMembersForSelect(workspace.id),
    getWorkspaceProjects(workspace.id),
  ]);

  return (
    <div className="space-y-6">
      <Link
        href={`/w/${slug}/projects`}
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" /> Back to projects
      </Link>
      <ProjectDetail
        slug={slug}
        project={JSON.parse(JSON.stringify(project))}
        stats={stats}
        tasks={JSON.parse(JSON.stringify(taskPage.items))}
        nextCursor={taskPage.nextCursor}
        members={members.map((m) => ({ id: m.user.id, name: m.user.name }))}
        projects={allProjects.map((p) => ({ id: p.id, name: p.name }))}
        currentUserId={user.id}
      />
    </div>
  );
}
