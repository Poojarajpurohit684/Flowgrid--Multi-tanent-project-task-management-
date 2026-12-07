"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, FolderKanban } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/misc";
import { useWorkspace } from "@/components/layout/workspace-context";
import { CreateProjectDialog } from "./create-project-dialog";
import { DeleteProjectDialog } from "./delete-project-dialog";
import { formatDate } from "@/lib/utils";
import type { ProjectWithStats } from "@/types";

export function ProjectsList({
  slug,
  projects,
  members,
  q,
  status,
}: {
  slug: string;
  projects: ProjectWithStats[];
  members: { id: string; name: string }[];
  q: string;
  status: string;
}) {
  const { role } = useWorkspace();
  const canManage = role === "OWNER" || role === "ADMIN";
  const router = useRouter();
  const [search, setSearch] = React.useState(q);
  const [statusFilter, setStatusFilter] = React.useState(status);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<ProjectWithStats | null>(null);

  // URL-synced filters
  React.useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (statusFilter) params.set("status", statusFilter);
      router.replace(`?${params.toString()}`);
    }, 300);
    return () => clearTimeout(t);
  }, [search, statusFilter, router]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold md:text-2xl">Projects</h2>
          <p className="text-sm text-slate-500">{projects.length} projects in this workspace</p>
        </div>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New project
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects…" className="pl-8" />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-40">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="ARCHIVED">Archived</option>
        </Select>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description={canManage ? "Create your first project to start tracking tasks." : "Ask an admin to create a project."}
          action={canManage ? <Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> New project</Button> : undefined}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Card key={p.id} className="group transition-shadow hover:shadow-md">
              <CardContent className="p-5">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <Link href={`/w/${slug}/projects/${p.id}`} className="text-sm font-semibold hover:underline">
                    {p.name}
                  </Link>
                  <Badge color={p.status === "ACTIVE" ? "blue" : p.status === "COMPLETED" ? "green" : "slate"}>
                    {p.status.toLowerCase()}
                  </Badge>
                </div>
                <p className="mb-4 line-clamp-2 min-h-[2rem] text-sm text-slate-500">
                  {p.description || "No description"}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{p._count.tasks} tasks</span>
                  <span>{formatDate(p.createdAt)}</span>
                </div>
                {canManage && (
                  <div className="mt-3 flex gap-2 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                    <Link href={`/w/${slug}/projects/${p.id}`}>
                      <Button variant="outline" size="sm">Open</Button>
                    </Link>
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => setDeleteTarget(p)}>
                      Delete
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateProjectDialog
        slug={slug}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <DeleteProjectDialog
        slug={slug}
        project={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
