"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Input, Select } from "@/components/ui/input";
import { X } from "lucide-react";

export function TaskFilters({
  members,
  projects,
  currentUserId,
}: {
  members: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  currentUserId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = React.useState(searchParams.get("q") ?? "");

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("cursor");
    router.replace(`${pathname}?${params.toString()}`);
  };

  React.useEffect(() => {
    const t = setTimeout(() => {
      if (q !== (searchParams.get("q") ?? "")) updateParam("q", q);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasFilters = ["status", "priority", "assignee", "q", "overdue", "projectId"].some((k) =>
    searchParams.get(k)
  );

  return (
    <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
      <div className="relative col-span-2 min-w-0 sm:col-span-1 sm:w-56">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks…" className="pr-8" />
        {q && (
          <button onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <Select value={searchParams.get("status") ?? ""} onChange={(e) => updateParam("status", e.target.value)} className="w-full sm:w-36">
        <option value="">All statuses</option>
        <option value="TODO">To Do</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="IN_REVIEW">In Review</option>
        <option value="DONE">Done</option>
      </Select>
      <Select value={searchParams.get("priority") ?? ""} onChange={(e) => updateParam("priority", e.target.value)} className="w-full sm:w-32">
        <option value="">Priority</option>
        <option value="URGENT">Urgent</option>
        <option value="HIGH">High</option>
        <option value="MEDIUM">Medium</option>
        <option value="LOW">Low</option>
      </Select>
      <Select value={searchParams.get("assignee") ?? ""} onChange={(e) => updateParam("assignee", e.target.value)} className="w-full sm:w-40">
        <option value="">All assignees</option>
        <option value="me">Assigned to me</option>
        <option value="unassigned">Unassigned</option>
        {members
          .filter((m) => m.id !== currentUserId)
          .map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
      </Select>
      <Select value={searchParams.get("projectId") ?? ""} onChange={(e) => updateParam("projectId", e.target.value)} className="w-full sm:w-44">
        <option value="">All projects</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </Select>
      <Select value={searchParams.get("sort") ?? "newest"} onChange={(e) => updateParam("sort", e.target.value)} className="w-full sm:w-40">
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="dueDate">Due date</option>
        <option value="priority">Priority</option>
        <option value="title">Title A–Z</option>
      </Select>
      <Select value={searchParams.get("overdue") ?? ""} onChange={(e) => updateParam("overdue", e.target.value)} className="w-full sm:w-32">
        <option value="">Any date</option>
        <option value="true">Overdue</option>
      </Select>
      {hasFilters && (
        <button
          onClick={() => router.replace(pathname)}
          className="col-span-2 text-left text-xs font-medium text-brand-600 hover:underline sm:col-span-1"
        >
          Clear all
        </button>
      )}
    </div>
  );
}
