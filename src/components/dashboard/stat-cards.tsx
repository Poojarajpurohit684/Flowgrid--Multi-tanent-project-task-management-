import { cn } from "@/lib/utils";
import {
  FolderKanban, ListTodo, CheckCircle2, Clock,
  TrendingUp, AlertTriangle, Users,
} from "lucide-react";

interface Stat {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  trend?: string;
}

export function StatCards({
  totalProjects, totalTasks, completed, pending, inProgress, overdue, members,
}: {
  totalProjects: number; totalTasks: number; completed: number; pending: number;
  inProgress: number; overdue: number; members: number;
}) {
  const stats: Stat[] = [
    { label: "Projects",    value: totalProjects, icon: FolderKanban,  iconBg: "bg-brand-50 dark:bg-brand-950/40", iconColor: "text-brand-600 dark:text-brand-400" },
    { label: "Total Tasks", value: totalTasks,    icon: ListTodo,       iconBg: "bg-brand-50 dark:bg-brand-950/40", iconColor: "text-brand-600 dark:text-brand-400" },
    { label: "Completed",   value: completed,     icon: CheckCircle2,   iconBg: "bg-brand-50 dark:bg-brand-950/40", iconColor: "text-brand-600 dark:text-brand-400" },
    { label: "In Progress", value: inProgress,    icon: TrendingUp,     iconBg: "bg-brand-50 dark:bg-brand-950/40", iconColor: "text-brand-600 dark:text-brand-400" },
    { label: "Pending",     value: pending,       icon: Clock,          iconBg: "bg-brand-50 dark:bg-brand-950/40", iconColor: "text-brand-600 dark:text-brand-400" },
    { label: "Overdue",     value: overdue,       icon: AlertTriangle,  iconBg: "bg-brand-50 dark:bg-brand-950/40", iconColor: "text-brand-600 dark:text-brand-400" },
    { label: "Members",     value: members,        icon: Users,          iconBg: "bg-brand-50 dark:bg-brand-950/40", iconColor: "text-brand-600 dark:text-brand-400" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {stats.map((s) => (
        <div
          key={s.label}
          className="group flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 hover:-translate-y-0.5"
        >
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", s.iconBg)}>
            <s.icon className={cn("h-4.5 w-4.5", s.iconColor)} />
          </span>
          <div>
            <span className="block text-2xl font-bold leading-none text-slate-900 dark:text-slate-100">
              {s.value}
            </span>
            <span className="mt-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              {s.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
