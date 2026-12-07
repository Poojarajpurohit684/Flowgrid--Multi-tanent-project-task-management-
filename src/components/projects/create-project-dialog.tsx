"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { createProject } from "@/actions/project.actions";
import { useToast } from "@/components/ui/toast";

export function CreateProjectDialog({
  slug,
  open,
  onClose,
}: {
  slug: string;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async () => {
    if (name.trim().length < 2) {
      setError("Project name must be at least 2 characters");
      return;
    }
    setError(null);
    setPending(true);
    const res = await createProject(slug, { name: name.trim(), description: description.trim() || undefined });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast("Project created", "success");
    setName("");
    setDescription("");
    onClose();
    router.refresh();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Create project">
      <div className="space-y-4">
        {error && <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950">{error}</p>}
        <div className="space-y-1.5">
          <Label htmlFor="project-name">Project name</Label>
          <Input id="project-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Website Redesign" autoFocus />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="project-desc">Description (optional)</Label>
          <Textarea id="project-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this project about?" />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={pending || name.trim().length < 2}>
            {pending ? "Creating…" : "Create project"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
