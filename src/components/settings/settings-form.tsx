"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { updateWorkspace, deleteWorkspace } from "@/actions/workspace.actions";
import { useToast } from "@/components/ui/toast";
import { useWorkspace } from "@/components/layout/workspace-context";

export function SettingsForm({
  slug,
  workspaceName,
  role,
}: {
  slug: string;
  workspaceName: string;
  role: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { workspaces } = useWorkspace();
  const [name, setName] = React.useState(workspaceName);
  const [saving, setSaving] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const canEdit = role === "OWNER" || role === "ADMIN";
  const canDelete = role === "OWNER";

  const save = async () => {
    if (name.trim().length < 2) return;
    setSaving(true);
    const res = await updateWorkspace(slug, { name: name.trim() });
    setSaving(false);
    if (!res.ok) { toast(res.error, "error"); return; }
    toast("Workspace updated", "success");
    router.refresh();
  };

  const confirmDelete = async () => {
    setDeleting(true);
    const res = await deleteWorkspace(slug);
    setDeleting(false);
    if (!res.ok) { toast(res.error, "error"); return; }
    toast("Workspace deleted", "success");
    const next = workspaces.find((w) => w.slug !== slug);
    router.push(next ? `/w/${next.slug}` : "/onboarding");
    router.refresh();
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-bold md:text-2xl">Settings</h2>
        <p className="text-sm text-slate-500">Manage this workspace</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>The workspace name shown to all members.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ws-name">Workspace name</Label>
            <Input
              id="ws-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!canEdit}
            />
          </div>
          {canEdit && (
            <Button onClick={save} disabled={saving || name.trim().length < 2}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-red-600">Danger zone</CardTitle>
          <CardDescription>
            Deleting this workspace permanently removes all projects, tasks, comments and activity.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {canDelete ? (
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              Delete workspace
            </Button>
          ) : (
            <p className="text-sm text-slate-500">Only the workspace owner can delete it.</p>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        pending={deleting}
        title="Delete workspace"
        description="This permanently deletes the workspace and all of its data. This cannot be undone."
        confirmLabel="Delete everything"
      />
    </div>
  );
}
