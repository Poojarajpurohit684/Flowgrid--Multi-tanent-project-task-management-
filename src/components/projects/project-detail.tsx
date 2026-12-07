"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { TasksTable } from "@/components/tasks/tasks-table";
import { useWorkspace } from "@/components/layout/workspace-context";
import { formatDate } from "@/lib/utils";
import type { ProjectWithStats, TaskWithRelations } from "@/types";

export function ProjectDetail({
  slug,
  project,
  stats,
  tasks,
  nextCursor,
  members,
  projects,
  currentUserId,
}: {
  slug: string;
  project: ProjectWithStats;
  stats: { total: number; byStatus: Record<string, number>; byPriority: Record<string, number> };
  tasks: TaskWithRelations[];
  nextCursor: string | null;
  members: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  currentUserId: string;
}) {
  const { role } = useWorkspace();
  const router = useRouter();
  const canManage = role === "OWNER" || role === "ADMIN";

  const progress = stats.total > 0 ? Math.round((stats.byStatus.DONE / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold md:text-2xl">{project.name}</h2>
            <Badge color={project.status === "ACTIVE" ? "blue" : project.status === "COMPLETED" ? "green" : "slate"}>
              {project.status.toLowerCase()}
            </Badge>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {project.description || "No description"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Created {formatDate(project.createdAt)} by {project.createdBy.name}
          </p>
        </div>
        <Link href={`/w/${slug}/board`}>
          <Button variant="outline">Open board</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total tasks", value: stats.total },
          { label: "To Do", value: stats.byStatus.TODO },
          { label: "In Progress", value: stats.byStatus.IN_PROGRESS },
          { label: "Done", value: stats.byStatus.DONE },
          { label: "Urgent", value: stats.byPriority.URGENT },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <span className="block text-2xl font-bold">{s.value}</span>
              <span className="text-xs text-slate-500">{s.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium">Progress</span>
            <span className="text-slate-500">{progress}% complete</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <div>
        <h3 className="mb-3 text-sm font-semibold">Tasks</h3>
        <TasksTable
          key={project.id}
          slug={slug}
          tasks={tasks}
          projects={projects}
          members={members}
          nextCursor={nextCursor}
          totalCount={stats.total}
          filterProjectId={project.id}
          showProject={false}
        />
      </div>
    </div>
  );
}
