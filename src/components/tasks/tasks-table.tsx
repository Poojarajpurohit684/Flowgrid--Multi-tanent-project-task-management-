"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, ListTodo, Pencil, Trash2, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, Avatar } from "@/components/ui/misc";
import { StatusBadge, PriorityBadge, DueDateBadge } from "@/components/shared/status";
import { Select } from "@/components/ui/input";
import { TaskDialog } from "./task-dialog";
import { DeleteTaskDialog } from "./delete-task-dialog";
import { updateTask, deleteTask as deleteTaskAction } from "@/actions/task.actions";
import { useToast } from "@/components/ui/toast";
import type { TaskWithRelations } from "@/types";

export function TasksTable({
  slug,
  tasks,
  projects,
  members,
  nextCursor,
  totalCount,
  filterProjectId,
  showProject = true,
  showNewButton = true,
}: {
  slug: string;
  tasks: TaskWithRelations[];
  projects: { id: string; name: string }[];
  members: { id: string; name: string }[];
  nextCursor: string | null;
  totalCount: number;
  filterProjectId?: string;
  showProject?: boolean;
  showNewButton?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editTask, setEditTask] = React.useState<TaskWithRelations | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<TaskWithRelations | null>(null);
  const [moving, setMoving] = React.useState<string | null>(null);

  const quickStatusChange = async (task: TaskWithRelations, status: string) => {
    if (task.status === status) return;
    setMoving(task.id);
    const res = await updateTask(slug, task.id, { status: status as TaskWithRelations["status"] });
    setMoving(null);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    toast("Status updated", "success");
    router.refresh();
  };

  const [items, setItems] = React.useState<TaskWithRelations[]>(tasks);
  const [cursor, setCursor] = React.useState<string | null>(nextCursor);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const hasLoadedMore = React.useRef(false);

  React.useEffect(() => {
    setItems((current) => {
      if (!hasLoadedMore.current) return tasks;
      const refreshedIds = new Set(tasks.map((task) => task.id));
      return [...tasks, ...current.filter((task) => !refreshedIds.has(task.id))];
    });
    if (!hasLoadedMore.current) setCursor(nextCursor);
  }, [tasks, nextCursor]);

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams(window.location.search);
      params.set("slug", slug);
      if (filterProjectId) params.set("projectId", filterProjectId);
      params.set("cursor", cursor);
      const res = await fetch(`/api/v1/tasks?${params.toString()}`);
      if (!res.ok) throw new Error("failed");
      const data: { items: TaskWithRelations[]; nextCursor: string | null } = await res.json();
      if (data.items.length > 0) hasLoadedMore.current = true;
      setItems((prev) => {
        const existingIds = new Set(prev.map((task) => task.id));
        return [...prev, ...data.items.filter((task) => !existingIds.has(task.id))];
      });
      setCursor(data.nextCursor);
    } catch {
      toast("Could not load more tasks", "error");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-4">
      {showNewButton && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">{totalCount} tasks</p>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New task
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="No tasks found"
          description="Try adjusting your filters, or create a new task."
          action={showNewButton ? (
            <Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> New task</Button>
          ) : undefined}
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {items.map((t) => (
              <Card key={t.id} className="space-y-3 p-4">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Link href={`/w/${slug}/tasks/${t.id}`} className="break-words text-sm font-medium hover:underline">
                      {t.title}
                    </Link>
                    {t._count.comments > 0 && (
                      <span className="ml-2 inline-flex items-center gap-0.5 text-xs text-slate-400">
                        <MessageSquare className="h-3 w-3" /> {t._count.comments}
                      </span>
                    )}
                    {showProject && <p className="mt-1 truncate text-xs text-slate-500">{t.project.name}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Edit"
                      aria-label={`Edit ${t.title}`}
                      onClick={() => setEditTask(t)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-600"
                      title="Delete"
                      aria-label={`Delete ${t.title}`}
                      onClick={() => setDeleteTarget(t)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">Status</p>
                    <Select
                      value={t.status}
                      onChange={(e) => quickStatusChange(t, e.target.value)}
                      disabled={moving === t.id}
                      className="h-8 w-full text-xs"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="IN_REVIEW">In Review</option>
                      <option value="DONE">Done</option>
                    </Select>
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">Priority</p>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">Due date</p>
                    <DueDateBadge dueDate={t.dueDate} status={t.status} />
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">Assignee</p>
                    {t.assignee ? (
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Avatar name={t.assignee.name} className="h-6 w-6 shrink-0 text-[10px]" />
                        <span className="truncate text-xs">{t.assignee.name}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Unassigned</span>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <Card className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <th className="px-4 py-3">Task</th>
                {showProject && <th className="px-4 py-3">Project</th>}
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Due date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr
                  key={t.id}
                  className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/60 dark:border-slate-800/60 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3">
                    <Link href={`/w/${slug}/tasks/${t.id}`} className="font-medium hover:underline">
                      {t.title}
                    </Link>
                    {t._count.comments > 0 && (
                      <span className="ml-2 inline-flex items-center gap-0.5 text-xs text-slate-400">
                        <MessageSquare className="h-3 w-3" /> {t._count.comments}
                      </span>
                    )}
                  </td>
                  {showProject && <td className="px-4 py-3 text-slate-500">{t.project.name}</td>}
                  <td className="px-4 py-3">
                    {t.assignee ? (
                      <span className="flex items-center gap-1.5">
                        <Avatar name={t.assignee.name} className="h-6 w-6 text-[10px]" />
                        <span className="hidden xl:inline">{t.assignee.name}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={t.status}
                      onChange={(e) => quickStatusChange(t, e.target.value)}
                      disabled={moving === t.id}
                      className="h-8 w-32 text-xs"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="IN_REVIEW">In Review</option>
                      <option value="DONE">Done</option>
                    </Select>
                  </td>
                  <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                  <td className="px-4 py-3"><DueDateBadge dueDate={t.dueDate} status={t.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit" onClick={() => setEditTask(t)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-600" title="Delete" onClick={() => setDeleteTarget(t)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </Card>
        </>
      )}

      {cursor && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}

      <TaskDialog
        slug={slug}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        projects={projects}
        members={members}
        mode="create"
      />
      <TaskDialog
        slug={slug}
        open={!!editTask}
        onClose={() => setEditTask(null)}
        projects={projects}
        members={members}
        mode="edit"
        task={editTask ? {
          id: editTask.id,
          title: editTask.title,
          description: editTask.description,
          projectId: editTask.projectId,
          assigneeId: editTask.assigneeId,
          priority: editTask.priority,
          status: editTask.status,
          dueDate: editTask.dueDate ? new Date(editTask.dueDate).toISOString() : null,
        } : undefined}
      />
      <DeleteTaskDialog
        slug={slug}
        task={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
