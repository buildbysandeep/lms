import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";

export async function listNotifications(userId: string, limit = 20) {
  const take = Math.min(Math.max(limit, 1), 50);

  const [items, readRows, unreadCount] = await Promise.all([
    prisma.adminNotification.findMany({
      orderBy: { createdAt: "desc" },
      take,
    }),
    prisma.adminNotificationRead.findMany({
      where: { userId },
      select: { notificationId: true },
    }),
    prisma.adminNotification.count({
      where: {
        reads: { none: { userId } },
      },
    }),
  ]);

  const readSet = new Set(readRows.map((r) => r.notificationId));

  return {
    unreadCount,
    items: items.map((n) => ({
      id: n.id,
      kind: n.kind,
      title: n.title,
      body: n.body,
      href: n.href,
      metadata: n.metadata,
      isRead: readSet.has(n.id),
      createdAt: n.createdAt,
    })),
  };
}

export async function getUnreadCount(userId: string) {
  const unreadCount = await prisma.adminNotification.count({
    where: { reads: { none: { userId } } },
  });
  return { unreadCount };
}

export async function markRead(userId: string, notificationId: string) {
  const row = await prisma.adminNotification.findUnique({ where: { id: notificationId } });
  if (!row) throw notFound("Notification not found");

  const existing = await prisma.adminNotificationRead.findUnique({
    where: { notificationId_userId: { notificationId, userId } },
  });
  if (existing) return { ok: true, alreadyRead: true };

  await prisma.adminNotificationRead.create({
    data: { notificationId, userId },
  });
  return { ok: true, alreadyRead: false };
}

export async function markAllRead(userId: string) {
  const unread = await prisma.adminNotification.findMany({
    where: { reads: { none: { userId } } },
    select: { id: true },
    take: 500,
  });
  if (unread.length === 0) return { ok: true };

  await prisma.adminNotificationRead.createMany({
    data: unread.map((n) => ({ notificationId: n.id, userId })),
    skipDuplicates: true,
  });
  return { ok: true };
}
