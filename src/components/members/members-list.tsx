"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Avatar, Badge } from "@/components/ui/misc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RoleBadge } from "@/components/shared/status";
import { useWorkspace } from "@/components/layout/workspace-context";
import { createInvitation, revokeInvitation } from "@/actions/invitation.actions";
import { removeMember, changeMemberRole } from "@/actions/workspace.actions";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import { Plus, Copy, Check, Trash2 } from "lucide-react";
import type { MemberWithUser } from "@/types";

type Invitation = {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  inviter: { name: string };
};

export function MembersList({
  slug,
  members,
  invitations,
}: {
  slug: string;
  members: MemberWithUser[];
  invitations: Invitation[];
}) {
  const { role, userEmail } = useWorkspace();
  const router = useRouter();
  const { toast } = useToast();
  const canManage = role === "OWNER" || role === "ADMIN";

  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState("MEMBER");
  const [inviting, setInviting] = React.useState(false);
  const [inviteUrl, setInviteUrl] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [removeTarget, setRemoveTarget] = React.useState<MemberWithUser | null>(null);
  const [removing, setRemoving] = React.useState(false);

  const submitInvite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    const res = await createInvitation(slug, { email: inviteEmail.trim(), role: inviteRole as "ADMIN" | "MEMBER" });
    setInviting(false);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    setInviteUrl(res.data!.url);
    setInviteEmail("");
    toast("Invitation created", "success");
    router.refresh();
  };

  const copyUrl = () => {
    if (!inviteUrl) return;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast("Invitation link copied", "success");
  };

  const revoke = async (id: string) => {
    const res = await revokeInvitation(slug, id);
    if (!res.ok) { toast(res.error, "error"); return; }
    toast("Invitation revoked", "success");
    router.refresh();
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    const res = await removeMember(slug, removeTarget.id);
    setRemoving(false);
    if (!res.ok) { toast(res.error, "error"); return; }
    toast("Member removed", "success");
    setRemoveTarget(null);
    router.refresh();
  };

  const changeRole = async (member: MemberWithUser, r: string) => {
    const res = await changeMemberRole(slug, { memberId: member.id, role: r as "ADMIN" | "MEMBER" });
    if (!res.ok) { toast(res.error, "error"); return; }
    toast("Role updated", "success");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold md:text-2xl">Team Members</h2>
          <p className="text-sm text-slate-500">{members.length} members</p>
        </div>
        {canManage && (
          <Button onClick={() => setInviteOpen(true)}>
            <Plus className="h-4 w-4" /> Invite member
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                {canManage && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Avatar name={m.user.name} />
                      <span>
                        <span className="block font-medium">{m.user.name}</span>
                        <span className="block text-xs text-slate-400">{m.user.email}</span>
                      </span>
                      {m.user.email === userEmail && (
                        <Badge color="brand" className="text-xs">You</Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {canManage && m.role !== "OWNER" && m.user.email !== userEmail ? (
                      <Select
                        value={m.role}
                        onChange={(e) => changeRole(m, e.target.value)}
                        className="h-8 w-28 text-xs"
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="MEMBER">Member</option>
                      </Select>
                    ) : (
                      <RoleBadge role={m.role} />
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(m.createdAt)}</td>
                  {canManage && (
                    <td className="px-4 py-3">
                      {m.role !== "OWNER" && m.user.email !== userEmail && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-600"
                          onClick={() => setRemoveTarget(m)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {canManage && invitations.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Pending invitations</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Invited by</th>
                  <th className="px-4 py-3">Expires</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {invitations.map((inv) => (
                  <tr key={inv.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3">{inv.email}</td>
                    <td className="px-4 py-3"><RoleBadge role={inv.role} /></td>
                    <td className="px-4 py-3 text-slate-500">{inv.inviter.name}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(inv.expiresAt)}</td>
                    <td className="px-4 py-3">
                      <Button variant="ghost" size="sm" className="text-red-600" onClick={() => revoke(inv.id)}>
                        Revoke
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onClose={() => { setInviteOpen(false); setInviteUrl(null); }} title="Invite member">
        <div className="space-y-4">
          {!inviteUrl ? (
            <>
              <div className="space-y-1.5">
                <Label>Email address</Label>
                <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="colleague@example.com" autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="w-full">
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
                <Button onClick={submitInvite} disabled={inviting || !inviteEmail.trim()}>
                  {inviting ? "Sending…" : "Create invitation"}
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-sm">Invitation created! Share this link with your colleague:</p>
              <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800">
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{inviteUrl}</span>
                <Button size="sm" variant="outline" onClick={copyUrl}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
              <p className="text-xs text-slate-500">The invitation link expires in 7 days.</p>
              <Button className="w-full" onClick={() => { setInviteOpen(false); setInviteUrl(null); }}>Done</Button>
            </div>
          )}
        </div>
      </Dialog>

      <ConfirmDialog
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={confirmRemove}
        pending={removing}
        title="Remove member"
        description={`Remove ${removeTarget?.user.name} from this workspace? They will lose access to all projects and tasks.`}
        confirmLabel="Remove member"
      />
    </div>
  );
}
