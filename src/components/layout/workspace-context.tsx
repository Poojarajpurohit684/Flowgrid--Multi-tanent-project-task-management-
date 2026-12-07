"use client";

import * as React from "react";

export interface WorkspaceCtx {
  slug: string;
  workspaceId: string;
  workspaceName: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  userName: string;
  userEmail: string;
  workspaces: { id: string; name: string; slug: string; role: string }[];
}

const Ctx = React.createContext<WorkspaceCtx | null>(null);

export function WorkspaceProvider({
  value,
  children,
}: {
  value: WorkspaceCtx;
  children: React.ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspace() {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
