"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, Select } from "@/components/ui/input";
import { createTask, updateTask } from "@/actions/task.actions";
import { useToast } from "@/components/ui/toast";

export interface TaskDialogData {
  id?: string;
  title?: string;
  description?: string | null;
  projectId?: string;
  assigneeId?: string | null;
  priority?: string;
  status?: string;
  dueDate?: string | null;
}

export function TaskDialog({
  slug,
  open,
  onClose,
  projects,
  members,
  defaultProjectId,
  task,
  mode,
}: {
  slug: string;
  open: boolean;
  onClose: () => void;
  projects: { id: string; name: string }[];
  members: { id: string; name: string }[];
  defaultProjectId?: string;
  task?: TaskDialogData;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = React.useState(task?.title ?? "");
  const [description, setDescription] = React.useState(task?.description ?? "");
  const [projectId, setProjectId] = React.useState(task?.projectId ?? defaultProjectId ?? "");
  const [assigneeId, setAssigneeId] = React.useState(task?.assigneeId ?? "");
  const [priority, setPriority] = React.useState(task?.priority ?? "MEDIUM");
  const [status, setStatus] = React.useState(task?.status ?? "TODO");
  const [dueDate, setDueDate] = React.useState(task?.dueDate ?? "");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTitle(task?.title ?? "");
      setDescription(task?.description ?? "");
      setProjectId(task?.projectId ?? defaultProjectId ?? "");
      setAssigneeId(task?.assigneeId ?? "");
      setPriority(task?.priority ?? "MEDIUM");
      setStatus(task?.status ?? "TODO");
      setDueDate(task?.dueDate ?? "");
      setError(null);
    }
  }, [open, task, defaultProjectId]);

  const handleSubmit = async () => {
    if (title.trim().length < 2) {
      setError("Task title must be at least 2 characters");
      return;
    }
    if (!projectId) {
      setError("Please select a project");
      return;
    }
    setError(null);
    setPending(true);

    const dueDateISO = dueDate ? new Date(dueDate + "T23:59:59").toISOString() : null;

    const res =
      mode === "create"
        ? await createTask(slug, {
            title: title.trim(),
            description: description.trim() || undefined,
            projectId,
            assigneeId: assigneeId || null,
            priority,
            dueDate: dueDateISO,
          })
        : await updateTask(slug, task!.id!, {
            title: title.trim(),
            description: description.trim() || undefined,
            assigneeId: assigneeId || null,
            priority: priority as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
            status: status as "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE",
            dueDate: dueDateISO,
          });

    setPending(false);
    if (!res.ok) {
      setError(res.error);
      toast(res.error, "error");
      return;
    }
    toast(mode === "create" ? "Task created" : "Task updated", "success");
    onClose();
    router.refresh();
  };

  return (
    <Dialog open={open} onClose={onClose} title={mode === "create" ? "Create task" : "Edit task"}>
      <div className="space-y-4">
        {error && <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950">{error}</p>}
        <div className="space-y-1.5">
          <Label htmlFor="task-title">Title</Label>
          <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Fix login bug" autoFocus />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="task-desc">Description (optional)</Label>
          <Textarea id="task-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Project</Label>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={mode === "edit"}>
              <option value="">Select…</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Assignee</Label>
            <Select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Due date</Label>
            <Input type="date" value={dueDate ? dueDate.slice(0, 10) : ""} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          {mode === "edit" && (
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </Select>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={pending || title.trim().length < 2 || !projectId}>
            {pending ? "Saving…" : mode === "create" ? "Create task" : "Save changes"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
