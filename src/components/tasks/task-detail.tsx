"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, Select } from "@/components/ui/input";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { StatusBadge, PriorityBadge, DueDateBadge } from "@/components/shared/status";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { updateTask, deleteTask } from "@/actions/task.actions";
import { createComment as createCommentAction, deleteComment as delComment, updateComment as editComment } from "@/actions/comment.actions";
import { useToast } from "@/components/ui/toast";
import { useWorkspace } from "@/components/layout/workspace-context";
import { formatDistanceToNow } from "date-fns";
import { formatDate } from "@/lib/utils";
import { Pencil, Trash2, MessageSquare, Send, CalendarDays, User } from "lucide-react";
import type { TaskWithRelations } from "@/types";
import { TaskDialog } from "./task-dialog";

type Comment = {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string; email: string };
};

export function TaskDetail({
  slug,
  task,
  comments,
  members,
  projects,
  currentUserId,
}: {
  slug: string;
  task: TaskWithRelations & { dueDate: string | null };
  comments: Comment[];
  members: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  currentUserId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { role } = useWorkspace();
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [commentText, setCommentText] = React.useState("");
  const [posting, setPosting] = React.useState(false);
  const [editingComment, setEditingComment] = React.useState<{ id: string; content: string } | null>(null);

  const isModerator = role !== "MEMBER";

  const submitComment = async () => {
    if (!commentText.trim()) return;
    setPosting(true);
    const res = await createCommentAction(slug, { taskId: task.id, content: commentText.trim() });
    setPosting(false);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    setCommentText("");
    router.refresh();
  };

  const saveCommentEdit = async () => {
    if (!editingComment || !editingComment.content.trim()) return;
    const res = await editComment(slug, editingComment.id, { content: editingComment.content.trim() });
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    setEditingComment(null);
    toast("Comment updated", "success");
    router.refresh();
  };

  const removeComment = async (id: string) => {
    const res = await delComment(slug, id);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    toast("Comment deleted", "success");
    router.refresh();
  };

  const changeStatus = async (status: string) => {
    const res = await updateTask(slug, task.id, { status: status as TaskWithRelations["status"] });
    if (!res.ok) { toast(res.error, "error"); return; }
    toast("Status updated", "success");
    router.refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Left: task info */}
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-xl font-bold md:text-2xl">{task.title}</h1>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
              {task.description || "No description."}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs uppercase text-slate-400">Project</p>
                <p className="mt-1 font-medium">{task.project.name}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Status</p>
                <div className="mt-1">
                  <Select value={task.status} onChange={(e) => changeStatus(e.target.value)} className="h-8 text-xs">
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </Select>
                </div>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Priority</p>
                <div className="mt-1"><PriorityBadge priority={task.priority} /></div>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Due date</p>
                <div className="mt-1"><DueDateBadge dueDate={task.dueDate} status={task.status} /></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="h-4 w-4 text-brand-600" /> Comments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {comments.length === 0 && (
              <p className="text-sm text-slate-500">No comments yet. Start the discussion.</p>
            )}
            {comments.map((c) => {
              const canEdit = c.author.id === currentUserId || isModerator;
              return (
                <div key={c.id} className="flex gap-3">
                  <Avatar name={c.author.name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{c.author.name}</span>
                      <span className="text-xs text-slate-400">
                        {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    {editingComment?.id === c.id ? (
                      <div className="mt-1.5 space-y-2">
                        <Textarea
                          value={editingComment.content}
                          onChange={(e) => setEditingComment({ ...editingComment, content: e.target.value })}
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={saveCommentEdit}>Save</Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingComment(null)}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">
                          {c.content}
                        </p>
                        {canEdit && (
                          <div className="mt-1 flex gap-2">
                            {c.author.id === currentUserId && (
                              <button onClick={() => setEditingComment({ id: c.id, content: c.content })} className="text-xs text-brand-600 hover:underline">
                                Edit
                              </button>
                            )}
                            <button onClick={() => removeComment(c.id)} className="text-xs text-red-600 hover:underline">
                              Delete
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="flex gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Avatar name={members.find((m) => m.id === currentUserId)?.name ?? "You"} />
              <div className="flex-1 space-y-2">
                <Textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment…"
                  rows={2}
                />
                <Button size="sm" onClick={submitComment} disabled={posting || !commentText.trim()}>
                  <Send className="h-3.5 w-3.5" /> {posting ? "Posting…" : "Comment"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right: metadata */}
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-slate-400" />
              {task.assignee ? (
                <span className="flex items-center gap-2">
                  <Avatar name={task.assignee.name} className="h-6 w-6 text-[10px]" />
                  {task.assignee.name}
                </span>
              ) : (
                <span className="text-slate-400">Unassigned</span>
              )}
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              Created {formatDate(task.createdAt)} by {task.createdBy.name}
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit — reuses the task dialog */}
      <TaskDialog
        slug={slug}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        projects={projects}
        members={members}
        mode="edit"
        task={{
          id: task.id,
          title: task.title,
          description: task.description,
          projectId: task.projectId,
          assigneeId: task.assigneeId,
          priority: task.priority,
          status: task.status,
          dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          const res = await deleteTask(slug, task.id);
          if (!res.ok) { toast(res.error, "error"); return; }
          toast("Task deleted", "success");
          router.push(`/w/${slug}/tasks`);
        }}
        title="Delete task"
        description={`This permanently deletes "${task.title}".`}
        confirmLabel="Delete task"
      />
    </div>
  );
}
