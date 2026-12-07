import { cn } from "@/lib/utils";
import { AlertTriangle, Circle, ArrowUpCircle, Eye, CheckCircle2, Zap, ArrowDown, ArrowUp, Minus, Flag } from "lucide-react";
import { formatDate, isOverdue } from "@/lib/utils";

/* ─── Status ─────────────────────────────────────────────────────────────── */
const STATUS_CFG: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  TODO:        { label: "To Do",       dot: "bg-slate-400",   bg: "bg-slate-100   dark:bg-slate-800",    text: "text-slate-700  dark:text-slate-300" },
  IN_PROGRESS: { label: "In Progress", dot: "bg-brand-600",   bg: "bg-brand-50    dark:bg-brand-900/50", text: "text-brand-600  dark:text-brand-300" },
  IN_REVIEW:   { label: "In Review",   dot: "bg-orange-500",  bg: "bg-orange-100  dark:bg-orange-900/50", text: "text-orange-700 dark:text-orange-300" },
  DONE:        { label: "Done",        dot: "bg-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/50", text: "text-emerald-700 dark:text-emerald-300" },
};

const PRIORITY_CFG: Record<string, { label: string; bg: string; text: string; dot: string }> = {
  LOW:    { label: "Low",    bg: "bg-slate-100   dark:bg-slate-800",    text: "text-slate-600  dark:text-slate-400", dot: "bg-slate-400"   },
  MEDIUM: { label: "Medium", bg: "bg-brand-100   dark:bg-brand-900/50", text: "text-brand-700  dark:text-brand-300", dot: "bg-brand-500"   },
  HIGH:   { label: "High",   bg: "bg-amber-100   dark:bg-amber-900/50", text: "text-amber-700  dark:text-amber-300", dot: "bg-amber-500"   },
  URGENT: { label: "Urgent", bg: "bg-red-100     dark:bg-red-900/50",   text: "text-red-700    dark:text-red-300",   dot: "bg-red-500"     },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.TODO;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", cfg.bg, cfg.text)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const cfg = PRIORITY_CFG[priority] ?? PRIORITY_CFG.MEDIUM;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", cfg.bg, cfg.text)}>
      <Flag className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export function DueDateBadge({ dueDate, status }: { dueDate: Date | string | null; status: string }) {
  if (!dueDate) return <span className="text-xs text-slate-400 dark:text-slate-500">—</span>;
  const over = isOverdue(dueDate, status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        over
          ? "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      )}
    >
      {over && <AlertTriangle className="h-3 w-3" />}
      {formatDate(dueDate)}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    OWNER:  "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100",
    ADMIN:  "bg-brand-100  text-brand-700  dark:bg-brand-900/50  dark:text-brand-300",
    MEMBER: "bg-slate-100  text-slate-600  dark:bg-slate-800     dark:text-slate-400",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", styles[role] ?? styles.MEMBER)}>
      {role}
    </span>
  );
}
