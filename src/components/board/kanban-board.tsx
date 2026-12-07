"use client";

import * as React from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Avatar, Badge } from "@/components/ui/misc";
import { PriorityBadge, DueDateBadge } from "@/components/shared/status";
import { TaskDialog } from "@/components/tasks/task-dialog";
import { moveTask } from "@/actions/task.actions";
import { useToast } from "@/components/ui/toast";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import type { TaskWithRelations } from "@/types";

const COLUMNS = [
  { id: "TODO", label: "To Do", color: "bg-slate-400" },
  { id: "IN_PROGRESS", label: "In Progress", color: "bg-brand-600" },
  { id: "IN_REVIEW", label: "In Review", color: "bg-orange-500" },
  { id: "DONE", label: "Done", color: "bg-emerald-500" },
] as const;

type ColumnId = (typeof COLUMNS)[number]["id"];

export function KanbanBoard({
  slug,
  tasks,
  projects,
  members,
  nextCursor,
}: {
  slug: string;
  tasks: TaskWithRelations[];
  projects: { id: string; name: string }[];
  members: { id: string; name: string }[];
  nextCursor: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [activeTask, setActiveTask] = React.useState<TaskWithRelations | null>(null);
  // Optimistic local state; reconciled with the server response.
  const [localTasks, setLocalTasks] = React.useState<TaskWithRelations[]>(tasks);
  const [cursor, setCursor] = React.useState<string | null>(nextCursor);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const hasLoadedMore = React.useRef(false);
  const [projectId, setProjectId] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);

  React.useEffect(() => {
    setLocalTasks((current) => {
      if (!hasLoadedMore.current) return tasks;
      const refreshedIds = new Set(tasks.map((task) => task.id));
      return [
        ...tasks,
        ...current.filter((task) => !refreshedIds.has(task.id)),
      ];
    });
    if (!hasLoadedMore.current) setCursor(nextCursor);
  }, [tasks, nextCursor]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const filtered = projectId ? localTasks.filter((t) => t.projectId === projectId) : localTasks;
  const filteredGrouped = React.useMemo(() => {
    const map: Record<ColumnId, TaskWithRelations[]> = { TODO: [], IN_PROGRESS: [], IN_REVIEW: [], DONE: [] };
    for (const t of filtered) map[t.status as ColumnId]?.push(t);
    return map;
  }, [filtered]);

  const onDragStart = (e: DragStartEvent) => {
    const id = String(e.active.id);
    setActiveTask(localTasks.find((t) => t.id === id) ?? null);
  };

  const onDragEnd = async (e: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = e;
    if (!over) return;
    const taskId = String(active.id);
    const newStatus = String(over.id) as ColumnId;
    const task = localTasks.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;

    // Optimistic update
    setLocalTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));

    const res = await moveTask(slug, taskId, newStatus);
    if (!res.ok) {
      // Roll back on failure — never leave the UI in an incorrect state.
      setLocalTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: task.status } : t)));
      toast(res.error, "error");
      return;
    }
    toast(`Moved to ${COLUMNS.find((c) => c.id === newStatus)?.label}`, "success");
    router.refresh();
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({ slug, cursor, limit: "50" });
      const response = await fetch(`/api/v1/tasks?${params.toString()}`);
      if (!response.ok) throw new Error("Could not load more board tasks");
      const page: { items: TaskWithRelations[]; nextCursor: string | null } = await response.json();
      if (page.items.length > 0) hasLoadedMore.current = true;
      setLocalTasks((current) => {
        const existingIds = new Set(current.map((task) => task.id));
        return [...current, ...page.items.filter((task) => !existingIds.has(task.id))];
      });
      setCursor(page.nextCursor);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not load more board tasks", "error");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-56">
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New task
          </Button>
        </div>

        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:overflow-visible sm:px-0">
          <div className="grid w-max grid-cols-4 gap-3 sm:w-auto sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {COLUMNS.map((col) => (
            <BoardColumn
              key={col.id}
              column={col}
              tasks={filteredGrouped[col.id]}
              slug={slug}
              onQuickAdd={() => {
                setCreateOpen(true);
              }}
            />
          ))}
          </div>
        </div>
        {cursor && (
          <div className="flex justify-center">
            <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? "Loading…" : "Load more tasks"}
            </Button>
          </div>
        )}
      </div>

      <DragOverlay>
        {activeTask && <TaskCard task={activeTask} slug={slug} dragging />}
      </DragOverlay>

      <TaskDialog
        slug={slug}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        projects={projects}
        members={members}
        mode="create"
      />
    </DndContext>
  );
}

function BoardColumn({
  column,
  tasks,
  slug,
  onQuickAdd,
}: {
  column: (typeof COLUMNS)[number];
  tasks: TaskWithRelations[];
  slug: string;
  onQuickAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[300px] w-[min(82vw,20rem)] flex-col rounded-xl border p-3 transition-colors sm:w-auto ${
        isOver
          ? "border-brand-400 bg-brand-50 dark:border-brand-700 dark:bg-brand-950/40"
          : "border-slate-200 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-900/60"
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className={`h-2.5 w-2.5 rounded-full ${column.color}`} />
          {column.label}
        </span>
        <span className="rounded-full bg-slate-200 px-2 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {tasks.length}
        </span>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto">
        {tasks.map((t) => (
          <TaskCard key={t.id} task={t} slug={slug} />
        ))}
        <button
          onClick={onQuickAdd}
          className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 py-2 text-xs text-slate-500 hover:border-brand-400 hover:text-brand-600 dark:border-slate-700"
        >
          <Plus className="h-3 w-3" /> Add task
        </button>
      </div>
    </div>
  );
}

function TaskCard({ task, slug, dragging }: { task: TaskWithRelations; slug: string; dragging?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id });
  const router = useRouter();

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={() => router.push(`/w/${slug}/tasks/${task.id}`)}
      className={`cursor-grab touch-none rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-900 ${
        isDragging || dragging ? "opacity-60 ring-2 ring-brand-300" : ""
      }`}
    >
      <p className="text-sm font-medium leading-snug">{task.title}</p>
      <p className="mt-0.5 text-xs text-slate-400">{task.project.name}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={task.priority} />
        <DueDateBadge dueDate={task.dueDate} status={task.status} />
      </div>
      <div className="mt-2 flex items-center justify-between">
        {task.assignee ? (
          <Avatar name={task.assignee.name} className="h-5 w-5 text-[9px]" />
        ) : (
          <span className="text-[10px] text-slate-400">Unassigned</span>
        )}
        {task._count?.comments > 0 && (
          <Badge className="text-[10px]">{task._count.comments} 💬</Badge>
        )}
      </div>
    </div>
  );
}
