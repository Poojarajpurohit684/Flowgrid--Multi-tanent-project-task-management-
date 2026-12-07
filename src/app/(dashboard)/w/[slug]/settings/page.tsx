import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { SettingsForm } from "@/components/settings/settings-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { workspace, membership } = await requireWorkspaceBySlug(slug);

  return (
    <SettingsForm
      slug={slug}
      workspaceName={workspace.name}
      role={membership.role}
      isOwner={membership.role === "OWNER"}
    />
  );
}
