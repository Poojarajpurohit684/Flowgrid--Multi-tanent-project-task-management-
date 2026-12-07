"use client";

import * as React from "react";
import { Bell, CheckCheck, Inbox, MessageSquare, UserPlus, CalendarClock, AlertCircle, Info, X } from "lucide-react";
import { markNotificationRead, markAllNotificationsRead } from "@/actions/notification.actions";
import { formatRelative } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  type: "TASK_ASSIGNED" | "TASK_MENTIONED" | "COMMENT" | "INVITATION" | "DUE_SOON" | "OVERDUE" | "GENERAL";
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
}

const TYPE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  TASK_ASSIGNED:  UserPlus,
  TASK_MENTIONED: UserPlus,
  COMMENT:        MessageSquare,
  INVITATION:     UserPlus,
  DUE_SOON:       CalendarClock,
  OVERDUE:        AlertCircle,
  GENERAL:        Info,
};

export function NotificationBell({
  notifications,
  unreadCount,
}: {
  notifications: NotificationItem[];
  unreadCount: number;
}) {
  const [open,  setOpen]  = React.useState(false);
  const [items, setItems] = React.useState(notifications);
  const [count, setCount] = React.useState(unreadCount);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => { setItems(notifications); setCount(unreadCount); }, [notifications, unreadCount]);

  React.useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const markRead = async (id: string, link?: string | null) => {
    setItems((p) => p.map((n) => n.id === id ? { ...n, read: true } : n));
    setCount((c) => Math.max(0, c - 1));
    await markNotificationRead(id);
    if (link) { setOpen(false); window.location.href = link; }
  };

  const markAll = async () => {
    setItems((p) => p.map((n) => ({ ...n, read: true })));
    setCount(0);
    await markAllNotificationsRead();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-lg transition-all",
          "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
          "dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        )}
        aria-label={`Notifications${count > 0 ? ` (${count} unread)` : ""}`}
      >
        <Bell className="h-4 w-4" />
        {count > 0 && (
          <span className="ping-dot absolute right-1.5 top-1.5 flex h-2 w-2 items-center justify-center rounded-full bg-brand-600 text-[9px] font-bold text-white" />
        )}
      </button>

      {open && (
        <div className="animate-fade-in absolute right-0 z-50 mt-2 w-[min(360px,calc(100vw-1rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Notifications</p>
              {count > 0 && (
                <span className="rounded-full bg-brand-100 px-1.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
                  {count}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {count > 0 && (
                <button
                  onClick={markAll}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/40"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="max-h-[400px] overflow-y-auto">
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                  <Inbox className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                </span>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">All caught up</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">No notifications yet.</p>
              </div>
            ) : (
              <ul>
                {items.map((n) => {
                  const Icon = TYPE_ICON[n.type] ?? Info;
                  return (
                    <li key={n.id} className="border-b border-slate-50 last:border-0 dark:border-slate-800/50">
                      <button
                        onClick={() => markRead(n.id, n.link)}
                        className={cn(
                          "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40",
                          !n.read && "bg-brand-50/60 dark:bg-brand-950/20"
                        )}
                      >
                        <span className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                          n.read
                            ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                            : "bg-brand-100 text-brand-600 dark:bg-brand-900/50 dark:text-brand-300"
                        )}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                              {n.title}
                            </span>
                            {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />}
                          </span>
                          {n.message && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {n.message}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                            {formatRelative(n.createdAt)}
                          </p>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
