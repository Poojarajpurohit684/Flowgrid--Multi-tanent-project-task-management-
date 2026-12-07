import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getWorkspaceMembers } from "@/data/workspace.data";
import { getWorkspaceInvitations } from "@/data/invitation.data";
import { MembersList } from "@/components/members/members-list";

export const metadata = { title: "Members" };

export default async function MembersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { workspace } = await requireWorkspaceBySlug(slug, ["OWNER", "ADMIN", "MEMBER"]);
  const [members, invitations] = await Promise.all([
    getWorkspaceMembers(workspace.id),
    getWorkspaceInvitations(workspace.id),
  ]);

  return (
    <MembersList
      slug={slug}
      members={JSON.parse(JSON.stringify(members))}
      invitations={JSON.parse(JSON.stringify(invitations))}
    />
  );
}
