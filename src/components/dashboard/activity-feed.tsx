import Link from "next/link";
import { Avatar } from "@/components/ui/misc";
import { RelativeTime } from "@/components/shared/relative-time";
import { formatActivity } from "@/lib/utils/activity";
import { History } from "lucide-react";
import type { ActivityWithActor } from "@/types";

interface Props {
  activities: ActivityWithActor[];
  slug?: string;
  showViewAll?: boolean;
}

export function ActivityFeed({ activities, slug, showViewAll = false }: Props) {
  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
          <History className="h-5 w-5 text-slate-400 dark:text-slate-500" />
        </span>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">No activity yet</p>
        <p className="text-xs text-slate-400">Actions like creating tasks and projects will appear here.</p>
      </div>
    );
  }

  return (
    <div>
      <ul className="space-y-3.5">
        {activities.map((a) => {
          const f = formatActivity({
            action: a.action,
            entityName: a.entityName,
            actor: a.actor,
            metadata: a.metadata ?? undefined,
          });

          return (
            <li key={a.id} className="flex items-start gap-3 min-w-0">
              <Avatar name={f.actor} size="sm" className="mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-snug text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{f.actor}</span>{" "}
                  <span>{f.verb}</span>{" "}
                  <span className="font-medium text-slate-900 dark:text-slate-100 break-words">
                    {f.entityName}
                  </span>
                  {f.detail && (
                    <span className="text-slate-500 dark:text-slate-400"> {f.detail}</span>
                  )}
                </p>
                <RelativeTime
                  date={a.createdAt}
                  className="text-xs text-slate-400 dark:text-slate-500"
                />
              </div>
            </li>
          );
        })}
      </ul>

      {showViewAll && slug && (
        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
          <Link
            href={`/w/${slug}/activity`}
            className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
          >
            View all activity →
          </Link>
        </div>
      )}
    </div>
  );
}
