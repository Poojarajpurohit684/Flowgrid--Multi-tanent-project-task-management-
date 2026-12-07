"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteProject } from "@/actions/project.actions";
import { useToast } from "@/components/ui/toast";
import type { ProjectWithStats } from "@/types";

export function DeleteProjectDialog({
  slug,
  project,
  onClose,
}: {
  slug: string;
  project: ProjectWithStats | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = React.useState(false);

  const handleConfirm = async () => {
    if (!project) return;
    setPending(true);
    const res = await deleteProject(slug, project.id);
    setPending(false);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    toast("Project deleted", "success");
    onClose();
    router.refresh();
  };

  return (
    <ConfirmDialog
      open={!!project}
      onClose={onClose}
      onConfirm={handleConfirm}
      pending={pending}
      title="Delete project"
      description={`This permanently deletes "${project?.name}" and all of its tasks. This cannot be undone.`}
      confirmLabel="Delete project"
    />
  );
}
