"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWorkspace } from "./workspace-context";
import { logoutUser } from "@/actions/auth.actions";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Logo } from "@/components/shared/logo";
import { cn, initials, avatarColor } from "@/lib/utils";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createWorkspace } from "@/actions/workspace.actions";
import { useToast } from "@/components/ui/toast";
import {
  LayoutDashboard, FolderKanban, ListTodo, Columns3,
  Users, Activity, Settings, ChevronsUpDown, Plus, LogOut,
  ChevronRight, MoreHorizontal,
} from "lucide-react";

const NAV = [
  { label: "Dashboard", href: "",          icon: LayoutDashboard },
  { label: "Projects",  href: "/projects", icon: FolderKanban },
  { label: "Tasks",     href: "/tasks",    icon: ListTodo },
  { label: "Board",     href: "/board",    icon: Columns3 },
  { label: "Members",   href: "/members",  icon: Users },
  { label: "Activity",  href: "/activity", icon: Activity },
  { label: "Settings",  href: "/settings", icon: Settings },
];

export function Sidebar() {
  const ctx       = useWorkspace();
  const pathname  = usePathname();
  const router    = useRouter();
  const { toast } = useToast();

  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const [createOpen,   setCreateOpen]   = React.useState(false);
  const [newName,      setNewName]      = React.useState("");
  const [creating,     setCreating]     = React.useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = React.useState(false);
  const switcherRef = React.useRef<HTMLDivElement>(null);

  const base     = `/w/${ctx.slug}`;
  const isActive = (href: string) =>
    href === "" ? pathname === base : pathname.startsWith(base + href);

  // Close switcher on outside click
  React.useEffect(() => {
    if (!switcherOpen) return;
    const h = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node))
        setSwitcherOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [switcherOpen]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const res = await createWorkspace({ name: newName.trim() });
    setCreating(false);
    if (!res.ok) { toast(res.error, "error"); return; }
    setCreateOpen(false);
    setNewName("");
    toast("Workspace created!", "success");
    router.push(`/w/${res.data!.slug}`);
    router.refresh();
  };

  return (
    <>
      {/* ── Desktop sidebar ───────────────────────────────────────────── */}
      <aside className="hidden md:flex sticky top-0 h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950">

        {/* Logo */}
        <div className="flex h-14 items-center border-b border-slate-200/80 px-5 dark:border-slate-800">
          <Link href="/" aria-label="WorkFlow home">
            <Logo size={26} />
          </Link>
        </div>

        {/* Workspace switcher */}
        <div className="relative p-3" ref={switcherRef}>
          <button
            onClick={() => setSwitcherOpen((o) => !o)}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/60"
          >
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white",
                avatarColor(ctx.workspaceName)
              )}
            >
              {initials(ctx.workspaceName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {ctx.workspaceName}
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                {ctx.role}
              </span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:text-slate-600 dark:group-hover:text-slate-300" />
          </button>

          {switcherOpen && (
            <div className="animate-fade-in absolute left-3 right-3 top-full z-30 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <p className="px-3 pb-1 pt-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Workspaces
              </p>
              {ctx.workspaces.map((w) => (
                <button
                  key={w.id}
                  onClick={() => { setSwitcherOpen(false); router.push(`/w/${w.slug}`); }}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800",
                    w.slug === ctx.slug && "bg-brand-50 font-medium text-brand-600 dark:bg-brand-950/40 dark:text-brand-300"
                  )}
                >
                  <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white", avatarColor(w.name))}>
                    {initials(w.name)}
                  </span>
                  <span className="flex-1 truncate">{w.name}</span>
                  {w.slug === ctx.slug && <ChevronRight className="h-3.5 w-3.5" />}
                </button>
              ))}
              <div className="border-t border-slate-100 p-1.5 dark:border-slate-800">
                <button
                  onClick={() => { setSwitcherOpen(false); setCreateOpen(true); }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/40"
                >
                  <Plus className="h-4 w-4" /> New workspace
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-2">
          <p className="mb-1 mt-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Menu
          </p>
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.label}
                href={`${base}${item.href}`}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                  active
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200"
                )}
              >
                <item.icon className={cn("h-4 w-4 shrink-0", active ? "text-brand-600 dark:text-brand-400" : "")} />
                <span>{item.label}</span>
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-600" />}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800">
          <div className="flex items-center gap-2 rounded-xl px-2 py-2">
            <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ring-2 ring-white dark:ring-slate-950", avatarColor(ctx.userName || "U"))}>
              {initials(ctx.userName || "U")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">{ctx.userName}</span>
              <span className="block truncate text-[11px] text-slate-400">{ctx.userEmail}</span>
            </span>
            <ThemeToggle />
            <form action={logoutUser}>
              <button
                type="submit"
                title="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ── Mobile bottom navigation ──────────────────────────────────── */}
      <div className="fixed bottom-0 inset-x-0 z-40 flex border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-950/95">
        {NAV.slice(0, 5).map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.label}
              href={`${base}${item.href}`}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors",
                active ? "text-brand-600 dark:text-brand-400" : "text-slate-500 dark:text-slate-500"
              )}
            >
              <item.icon className={cn("h-5 w-5", active && "text-brand-600 dark:text-brand-400")} />
              {item.label}
            </Link>
          );
        })}
        <div className="relative flex-1">
          <button
            type="button"
            aria-expanded={mobileMoreOpen}
            aria-label="More navigation"
            onClick={() => setMobileMoreOpen((open) => !open)}
            className="flex w-full flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-slate-500 dark:text-slate-400"
          >
            <MoreHorizontal className="h-5 w-5" />
            More
          </button>
          {mobileMoreOpen && (
            <div className="absolute bottom-full right-2 mb-2 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              {NAV.slice(5).map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.label}
                    href={`${base}${item.href}`}
                    onClick={() => setMobileMoreOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm",
                      active
                        ? "bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create workspace dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create workspace" description="Give your new workspace a name">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="new-ws-name">Workspace name</Label>
            <Input
              id="new-ws-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Acme Marketing"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating || !newName.trim()}>
              {creating ? "Creating…" : "Create workspace"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
