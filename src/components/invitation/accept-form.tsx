"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { acceptInvitation } from "@/actions/invitation.actions";
import { useToast } from "@/components/ui/toast";

export function AcceptInvitationForm({
  token,
  workspaceName,
  role,
}: {
  token: string;
  workspaceName: string;
  role: string;
  inviterName: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const accept = async () => {
    setPending(true);
    const res = await acceptInvitation(token);
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast(`Welcome to ${res.data!.name}!`, "success");
    router.push(`/w/${res.data!.slug}`);
    router.refresh();
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 font-bold text-white">
        {workspaceName[0]}
      </div>
      <h1 className="text-xl font-bold">Join {workspaceName}</h1>
      <p className="mt-2 text-sm text-slate-500">
        You have been invited as <span className="font-medium">{role.toLowerCase()}</span>.
      </p>
      {error && (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950">
          {error}
        </p>
      )}
      <Button className="mt-6 w-full" onClick={accept} disabled={pending}>
        {pending ? "Joining…" : "Accept invitation"}
      </Button>
    </div>
  );
}
