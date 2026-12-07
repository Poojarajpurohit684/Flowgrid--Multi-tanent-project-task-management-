import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getWorkspaceActivity } from "@/data/workspace.data";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { History } from "lucide-react";

export const metadata = { title: "Activity" };

export default async function ActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { slug } = await params;
  const { cursor } = await searchParams;
  const { workspace } = await requireWorkspaceBySlug(slug);
  const activities = await getWorkspaceActivity(workspace.id, 30, cursor);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold md:text-2xl">Activity</h2>
        <p className="text-sm text-slate-500">Everything that happened in this workspace</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4 text-brand-600" /> Workspace history
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityFeed activities={JSON.parse(JSON.stringify(activities))} />
        </CardContent>
      </Card>
    </div>
  );
}
