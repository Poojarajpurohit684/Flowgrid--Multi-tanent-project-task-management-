import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/guards";
import { getUserWorkspaces } from "@/data/workspace.data";
import { Button } from "@/components/ui/button";
import { Logo, FlowgridMark } from "@/components/shared/logo";
import {
  KanbanSquare,
  ListTodo,
  Users,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  Check,
} from "lucide-react";

export default async function Home() {
  const user = await getSessionUser();
  if (user) {
    const workspaces = await getUserWorkspaces(user.id);
    if (workspaces.length > 0) redirect(`/w/${workspaces[0].workspace.slug}`);
    redirect("/onboarding");
  }

  const features = [
    {
      icon: KanbanSquare,
      title: "Kanban Boards",
      desc: "Drag and drop tasks across To Do, In Progress, In Review and Done with instant, optimistic updates.",
    },
    {
      icon: ListTodo,
      title: "Task Management",
      desc: "Priorities, assignees, due dates, comments, search, filters and pagination — everything a team needs.",
    },
    {
      icon: Users,
      title: "Team Collaboration",
      desc: "Invite members, assign granular roles, comment on tasks and follow a full activity timeline.",
    },
    {
      icon: BarChart3,
      title: "Analytics",
      desc: "Workspace dashboards with live charts for status, priority, weekly completion and project progress.",
    },
    {
      icon: ShieldCheck,
      title: "Secure Multi-Tenancy",
      desc: "Every query is workspace-scoped. Cross-tenant access is blocked at the server, on every request.",
    },
  ];

  const highlights = ["Unlimited projects", "Role-based access", "Activity timeline"];

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-ink-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-slate-50/80 backdrop-blur-md dark:border-slate-800/70 dark:bg-ink-900/80">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="sm:h-9 sm:px-4 sm:text-sm">
                Log in
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="sm:h-9 sm:px-4 sm:text-sm">
                Get started
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-brand-50/50 dark:bg-brand-950/20"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-medium text-brand-700 shadow-sm dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-300">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
              Multi-tenant project &amp; task management
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Plan smarter.{" "}
              <span className="text-brand-600 dark:text-brand-400">
                Work together.
              </span>{" "}
              Deliver better.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-slate-600 sm:text-lg lg:mx-0 dark:text-slate-400">
              Flowgrid gives your team one calm, organized home for workspaces, projects,
              Kanban boards and tasks — with the analytics to keep every delivery on track.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link href="/register">
                <Button size="lg" className="w-full sm:w-auto">
                  Create your workspace <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Log in
                </Button>
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-slate-500 lg:justify-start dark:text-slate-400">
              {highlights.map((h) => (
                <li key={h} className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-brand-600" /> {h}
                </li>
              ))}
            </ul>
          </div>

          {/* Product mock — pure CSS, on-brand */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center gap-1.5 px-1.5 pt-0.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-auto flex items-center gap-1.5">
                  <FlowgridMark size={16} />
                  <span className="text-xs font-semibold">Flowgrid</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { title: "To Do", tint: "bg-slate-400", rows: ["Design system", "API contract"] },
                  { title: "In Progress", tint: "bg-brand-500", rows: ["Kanban board", "Invites"] },
                  { title: "Done", tint: "bg-emerald-500", rows: ["Auth flow", "Roles"] },
                ].map((col) => (
                  <div
                    key={col.title}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold">
                      <span className={`h-2 w-2 rounded-full ${col.tint}`} />
                      {col.title}
                    </div>
                    <div className="space-y-1.5">
                      {col.rows.map((r) => (
                        <div
                          key={r}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-[11px] font-medium shadow-sm dark:border-slate-700 dark:bg-slate-900"
                        >
                          {r}
                          <div className="mt-1.5 h-1 w-8 rounded-full bg-brand-200 dark:bg-brand-900" />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Everything your team needs to ship
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            A complete, production-style SaaS — not just a dashboard.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-800"
            >
              <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-100 dark:bg-brand-950 dark:text-brand-400">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{f.desc}</p>
            </div>
          ))}

          {/* CTA tile fills the last grid slot on large screens */}
          <div className="flex flex-col justify-between rounded-xl border border-transparent bg-brand-600 p-6 text-white shadow-sm">
            <div>
              <h3 className="font-semibold">Ready in minutes</h3>
              <p className="mt-1 text-sm text-white/80">
                Spin up a workspace, invite your team and start moving work forward today.
              </p>
            </div>
            <Link href="/register" className="mt-4">
              <Button className="w-full bg-white text-brand-700 hover:bg-white/90">
                Get started free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 dark:text-slate-400">
          <Logo size={24} />
          <p>Plan smarter. Work together. Deliver better.</p>
        </div>
      </footer>
    </main>
  );
}
