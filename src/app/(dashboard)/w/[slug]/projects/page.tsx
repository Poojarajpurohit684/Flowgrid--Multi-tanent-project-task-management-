import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getWorkspaceProjects } from "@/data/project.data";
import { ProjectsList } from "@/components/projects/projects-list";
import { getMembersForSelect } from "@/data/workspace.data";

export const metadata = { title: "Projects" };

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { workspace } = await requireWorkspaceBySlug(slug);
  const [projects, members] = await Promise.all([
    getWorkspaceProjects(workspace.id, { q: sp.q, status: sp.status }),
    getMembersForSelect(workspace.id),
  ]);

  return (
    <ProjectsList
      slug={slug}
      projects={JSON.parse(JSON.stringify(projects))}
      members={members.map((m) => ({ id: m.user.id, name: m.user.name }))}
      q={sp.q ?? ""}
      status={sp.status ?? ""}
    />
  );
}
