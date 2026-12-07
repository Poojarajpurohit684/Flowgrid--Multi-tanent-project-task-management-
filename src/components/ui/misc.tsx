import * as React from "react";
import { cn, initials, avatarColor } from "@/lib/utils";

/* ─── Badge ──────────────────────────────────────────────────────────────── */
const badgeColors: Record<string, string> = {
  slate:  "bg-slate-100  text-slate-700  dark:bg-slate-800  dark:text-slate-300",
  brand:  "bg-brand-50   text-brand-600  dark:bg-brand-900/50 dark:text-brand-300",
  blue:   "bg-brand-50   text-brand-600  dark:bg-brand-900/50 dark:text-brand-300",
  green:  "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  yellow: "bg-amber-100  text-amber-700  dark:bg-amber-900/40 dark:text-amber-300",
  red:    "bg-red-100    text-red-700    dark:bg-red-900/40  dark:text-red-300",
  purple: "bg-brand-50   text-brand-600  dark:bg-brand-900/50 dark:text-brand-300",
  orange: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
};

export function Badge({
  className,
  color = "slate",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { color?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        badgeColors[color] ?? badgeColors.slate,
        className
      )}
      {...props}
    />
  );
}

/* ─── Skeleton ───────────────────────────────────────────────────────────── */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800",
        className
      )}
      {...props}
    />
  );
}

/* ─── Avatar ─────────────────────────────────────────────────────────────── */
const colorMap: Record<string, string> = {
  "bg-brand-600": "bg-brand-600",
  "bg-brand-500": "bg-brand-500",
  "bg-brand-700": "bg-brand-700",
  "bg-slate-500": "bg-slate-500",
  "bg-slate-600": "bg-slate-600",
  "bg-slate-400": "bg-slate-400",
};

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const color = avatarColor(name);
  const sizes = { xs: "h-5 w-5 text-[9px]", sm: "h-6 w-6 text-[10px]", md: "h-8 w-8 text-xs", lg: "h-10 w-10 text-sm" };
  return (
    <span
      title={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-slate-900",
        colorMap[color] ?? "bg-brand-500",
        sizes[size],
        className
      )}
    >
      {initials(name)}
    </span>
  );
}

/* ─── Empty state ────────────────────────────────────────────────────────── */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 py-14 text-center dark:border-slate-700 dark:bg-slate-900/30">
      <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
        <Icon className="h-7 w-7 text-slate-400 dark:text-slate-500" />
      </span>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</p>
      {description && (
        <p className="mt-1.5 max-w-xs text-sm text-slate-500 dark:text-slate-400">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ─── Divider ────────────────────────────────────────────────────────────── */
export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-slate-200 dark:border-slate-800", className)} />;
}
