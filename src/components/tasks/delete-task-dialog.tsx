"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteTask } from "@/actions/task.actions";
import { useToast } from "@/components/ui/toast";
import type { TaskWithRelations } from "@/types";

export function DeleteTaskDialog({
  slug,
  task,
  onClose,
}: {
  slug: string;
  task: TaskWithRelations | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = React.useState(false);

  const handleConfirm = async () => {
    if (!task) return;
    setPending(true);
    const res = await deleteTask(slug, task.id);
    setPending(false);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    toast("Task deleted", "success");
    onClose();
    router.refresh();
  };

  return (
    <ConfirmDialog
      open={!!task}
      onClose={onClose}
      onConfirm={handleConfirm}
      pending={pending}
      title="Delete task"
      description={`This permanently deletes "${task?.title}". This cannot be undone.`}
      confirmLabel="Delete task"
    />
  );
}
