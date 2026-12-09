import { notFound, redirect } from "next/navigation";
import crypto from "crypto";
import { getSessionUser } from "@/lib/auth/guards";
import {
  getInvitationByTokenHash,
  invitationRecipientHasAccount,
} from "@/data/invitation.data";
import { getInvitationAuthRedirect } from "@/lib/auth/redirects";
import { AcceptInvitationForm } from "@/components/invitation/accept-form";

export const metadata = { title: "Workspace invitation" };

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const invitation = await getInvitationByTokenHash(tokenHash);
  if (!invitation) notFound();

  const user = await getSessionUser();
  if (!user) {
    const hasAccount = await invitationRecipientHasAccount(invitation.email);
    redirect(getInvitationAuthRedirect(token, invitation.email, hasAccount));
  }

  const expired = invitation.status !== "PENDING" || invitation.expiresAt.getTime() < Date.now();
  const emailMatches = user.email.toLowerCase() === invitation.email;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-md">
        {expired ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-900 dark:bg-slate-900">
            <h1 className="text-xl font-bold">Invitation unavailable</h1>
            <p className="mt-2 text-sm text-slate-500">
              This invitation has expired or has already been used.
            </p>
          </div>
        ) : !emailMatches ? (
          <div className="rounded-xl border border-amber-200 bg-white p-8 text-center shadow-sm dark:border-amber-900 dark:bg-slate-900">
            <h1 className="text-xl font-bold">Wrong account</h1>
            <p className="mt-2 text-sm text-slate-500">
              This invitation was sent to <span className="font-medium">{invitation.email}</span>,
              but you are signed in as <span className="font-medium">{user.email}</span>.
              Log in with the invited email address to accept.
            </p>
          </div>
        ) : (
          <AcceptInvitationForm
            token={token}
            workspaceName={invitation.workspace.name}
            role={invitation.role}
            inviterName=""
          />
        )}
      </div>
    </main>
  );
}
