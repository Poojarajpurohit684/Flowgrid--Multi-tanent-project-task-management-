"use client";

import * as React from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area, CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/* Palette values are defined with the shared design tokens in globals.css. */
const STATUS_COLORS = [
  "var(--status-todo)",
  "var(--status-in-progress)",
  "var(--status-in-review)",
  "var(--status-done)",
];
const PRIORITY_COLORS = [
  "var(--status-todo)",
  "var(--status-in-progress)",
  "var(--status-in-review)",
  "var(--status-urgent)",
];

/* Custom tooltip */
function ChartTooltip({ active, payload, label }: {
  active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label && <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</p>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-xs">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-500 dark:text-slate-400">{p.name}:</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function ChartCard({ title, children, className }: {
  title: string; children: React.ReactNode; className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">{children}</CardContent>
    </Card>
  );
}

export function DashboardCharts({
  byStatus, byPriority, weekly, progress,
}: {
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  weekly: { week: string; completed: number }[];
  progress: { name: string; total: number; done: number }[];
}) {
  const statusData = [
    { name: "To Do",       value: byStatus.TODO        ?? 0 },
    { name: "In Progress", value: byStatus.IN_PROGRESS ?? 0 },
    { name: "In Review",   value: byStatus.IN_REVIEW   ?? 0 },
    { name: "Done",        value: byStatus.DONE        ?? 0 },
  ];
  const priorityData = [
    { name: "Low",    value: byPriority.LOW    ?? 0 },
    { name: "Medium", value: byPriority.MEDIUM ?? 0 },
    { name: "High",   value: byPriority.HIGH   ?? 0 },
    { name: "Urgent", value: byPriority.URGENT ?? 0 },
  ];

  const axisStyle = { fontSize: 11, fill: "var(--text-subtle)" };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Pie: by status */}
      <ChartCard title="Tasks by status">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData.filter((d) => d.value > 0)}
                dataKey="value"
                nameKey="name"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                strokeWidth={0}
              >
                {statusData.map((_, i) => (
                  <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Bar: by priority */}
      <ChartCard title="Tasks by priority">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={priorityData} barSize={28}>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={axisStyle} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={axisStyle} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "var(--chart-cursor)" }} content={<ChartTooltip />} />
              <Bar dataKey="value" name="Tasks" radius={[6, 6, 0, 0]}>
                {priorityData.map((_, i) => (
                  <Cell key={i} fill={PRIORITY_COLORS[i % PRIORITY_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Area: weekly completions */}
      <ChartCard title="Weekly completions">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weekly}>
              <defs>
                <linearGradient id="grad-done" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="var(--status-done)" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="var(--status-done)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis dataKey="week" tick={axisStyle} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={axisStyle} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed"
                stroke="var(--status-done)"
                strokeWidth={2.5}
                fill="url(#grad-done)"
                dot={{ fill: "var(--status-done)", r: 3, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Bar: project progress */}
      <ChartCard title="Project progress" className="lg:col-span-3">
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={progress} layout="vertical" barSize={16}>
              <CartesianGrid horizontal={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} tick={axisStyle} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={120} tick={axisStyle} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "var(--chart-cursor)" }} content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="done"  name="Done"  stackId="a" fill="var(--status-done)" radius={[0, 0, 0, 0]} />
              <Bar dataKey="total" name="Total" stackId="a" fill="var(--chart-grid)" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}
