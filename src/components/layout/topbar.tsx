"use client";

import * as React from "react";
import { useWorkspace } from "./workspace-context";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { NotificationBell, type NotificationItem } from "./notification-bell";
import { UserMenu } from "./user-menu";
import { cn } from "@/lib/utils";

const PAGE_TITLES: [string, string][] = [
  ["/projects", "Projects"],
  ["/tasks",    "Tasks"],
  ["/board",    "Kanban Board"],
  ["/members",  "Team Members"],
  ["/activity", "Activity"],
  ["/settings", "Settings"],
];

export function Topbar({
  notifications,
  unreadCount,
}: {
  notifications: NotificationItem[];
  unreadCount: number;
}) {
  const ctx    = useWorkspace();
  const pathname = usePathname();
  const router   = useRouter();
  const sp       = useSearchParams();
  const [q, setQ] = React.useState(sp.get("q") ?? "");
  const [focused, setFocused] = React.useState(false);

  const title = PAGE_TITLES.find(([prefix]) => pathname.includes(prefix))?.[1] ?? "Dashboard";

  React.useEffect(() => {
    const timer = setTimeout(() => {
      const current = sp.get("q") ?? "";
      if (q !== current && pathname.includes("/tasks")) {
        const params = new URLSearchParams(sp.toString());
        q ? params.set("q", q) : params.delete("q");
        params.delete("cursor");
        router.replace(`?${params.toString()}`);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [q, pathname, router, sp]);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200/80 glass px-4 md:px-6 dark:border-slate-800">
      {/* Page title (desktop) */}
      <h1 className="hidden text-sm font-semibold text-slate-900 md:block dark:text-slate-100">
        {title}
      </h1>

      {/* Search */}
      <div className={cn("relative min-w-0 flex-1 md:ml-auto md:flex-none md:w-64 md:transition-all md:duration-200", focused && "md:w-80")}>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search tasks…"
          className="h-8 pl-8 pr-7 text-xs"
          onKeyDown={(e) => {
            if (e.key === "Enter" && q)
              router.push(`/w/${ctx.slug}/tasks?q=${encodeURIComponent(q)}`);
            if (e.key === "Escape") { setQ(""); (e.target as HTMLInputElement).blur(); }
          }}
        />
        {q && (
          <button
            onClick={() => setQ("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        <NotificationBell notifications={notifications} unreadCount={unreadCount} />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
