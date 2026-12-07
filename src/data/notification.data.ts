import "server-only";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/guards";

export async function getUserNotifications(limit = 30) {
  const user = await requireUser();
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, read: false },
  });
  return { notifications, unreadCount };
}

export async function countUnreadNotifications() {
  const user = await requireUser();
  return prisma.notification.count({
    where: { userId: user.id, read: false },
  });
}
