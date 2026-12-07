import { type PrismaClient, type Prisma } from "@prisma/client";

export interface ActivityPayload {
  workspaceId: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string;
  entityName: string;
  metadata?: Record<string, unknown>;
}

/** Create an activity row inside an already-open transaction or new query. */
export async function createActivity(
  tx: Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">,
  payload: ActivityPayload
) {
  return tx.activity.create({
    data: {
      workspaceId: payload.workspaceId,
      actorId: payload.actorId,
      action: payload.action,
      entityType: payload.entityType,
      entityId: payload.entityId,
      entityName: payload.entityName,
      metadata: payload.metadata
        ? (payload.metadata as Prisma.InputJsonValue)
        : undefined,
    },
  });
}
