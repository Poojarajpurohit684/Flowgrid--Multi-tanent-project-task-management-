import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { getWorkspaceBySlug, getUserWorkspaces } from "@/data/workspace.data";
import { prisma } from "@/lib/db/prisma";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { WorkspaceProvider } from "@/components/layout/workspace-context";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const user = await requireUser();
  const { slug } = await params;

  const workspace = await getWorkspaceBySlug(slug);
  if (!workspace) redirect("/");

  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId: workspace.id } },
  });
  if (!membership) redirect("/");

  const [allMemberships, notifications] = await Promise.all([
    getUserWorkspaces(user.id),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const workspaces = allMemberships.map((m) => ({
    id: m.workspace.id,
    name: m.workspace.name,
    slug: m.workspace.slug,
    role: m.role as string,
  }));
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <WorkspaceProvider
      value={{
        slug,
        workspaceName: workspace.name,
        workspaceId: workspace.id,
        role: membership.role,
        userName: user.name,
        userEmail: user.email,
        workspaces,
      }}
    >
      <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            notifications={JSON.parse(JSON.stringify(notifications))}
            unreadCount={unreadCount}
          />
          <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6 lg:p-8">
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </WorkspaceProvider>
  );
}
