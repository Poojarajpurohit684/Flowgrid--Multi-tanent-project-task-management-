"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/guards";
import type { ActionResponse } from "@/types";

export async function markNotificationRead(id: string): Promise<ActionResponse> {
  const user = await requireUser();
  const notif = await prisma.notification.findFirst({
    where: { id, userId: user.id },
  });
  if (!notif) return { ok: false, error: "Notification not found" };
  if (!notif.read) {
    await prisma.notification.update({ where: { id }, data: { read: true } });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<ActionResponse> {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
