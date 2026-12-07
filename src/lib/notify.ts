import { type PrismaClient } from "@prisma/client";

export type NotifyType =
  | "TASK_ASSIGNED"
  | "TASK_MENTIONED"
  | "COMMENT"
  | "INVITATION"
  | "DUE_SOON"
  | "OVERDUE"
  | "GENERAL";

export interface NotifyPayload {
  userId: string;
  type: NotifyType;
  title: string;
  message?: string;
  link?: string;
  workspaceId?: string;
}

/**
 * Create a notification inside an already-open transaction (or new query).
 * No-op when `userId` is undefined/null, so callers can safely pass
 * optional assignees/creators without branching.
 */
export async function notify(
  tx: Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">,
  payload: NotifyPayload
) {
  if (!payload.userId) return;
  return tx.notification.create({
    data: {
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      link: payload.link,
      workspaceId: payload.workspaceId,
    },
  });
}
