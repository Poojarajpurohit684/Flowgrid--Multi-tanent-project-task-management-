import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge, PriorityBadge, DueDateBadge } from "@/components/shared/status";
import { ListTodo } from "lucide-react";
import type { TaskWithRelations } from "@/types";

export function MyTasksList({ tasks, slug }: { tasks: TaskWithRelations[]; slug: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ListTodo className="h-4 w-4 text-brand-600" /> My assigned tasks
        </CardTitle>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">No tasks assigned to you. Time to relax or pick one up!</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {tasks.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <Link
                  href={`/w/${slug}/tasks/${t.id}`}
                  className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                >
                  {t.title}
                </Link>
                <span className="hidden text-xs text-slate-400 sm:inline">{t.project.name}</span>
                <PriorityBadge priority={t.priority} />
                <StatusBadge status={t.status} />
                <DueDateBadge dueDate={t.dueDate} status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
