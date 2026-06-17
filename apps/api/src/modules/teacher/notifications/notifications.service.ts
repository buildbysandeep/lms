import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { markTeacherNotificationsReadForThread } from "../../../lib/teacher-notifications.js";

export async function listNotifications(teacherProfileId: string, limit = 40) {
  const [items, unreadCount] = await Promise.all([
    prisma.teacherNotification.findMany({
      where: { teacherProfileId },
      orderBy: { createdAt: "desc" },
      take: Math.min(Math.max(limit, 1), 50),
    }),
    prisma.teacherNotification.count({
      where: { teacherProfileId, readAt: null },
    }),
  ]);

  return {
    unreadCount,
    items: items.map((n) => ({
      id: n.id,
      kind: n.kind,
      title: n.title,
      body: n.body,
      href: n.href,
      metadata: n.metadata,
      isRead: n.readAt !== null,
      readAt: n.readAt,
      createdAt: n.createdAt,
    })),
  };
}

export async function getUnreadCount(teacherProfileId: string) {
  const unreadCount = await prisma.teacherNotification.count({
    where: { teacherProfileId, readAt: null },
  });
  return { unreadCount };
}

export async function markRead(teacherProfileId: string, notificationId: string) {
  const row = await prisma.teacherNotification.findFirst({
    where: { id: notificationId, teacherProfileId },
  });
  if (!row) throw notFound("Notification not found");
  if (row.readAt) return { ok: true, alreadyRead: true };
  await prisma.teacherNotification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
  return { ok: true, alreadyRead: false };
}

export async function markAllRead(teacherProfileId: string) {
  await prisma.teacherNotification.updateMany({
    where: { teacherProfileId, readAt: null },
    data: { readAt: new Date() },
  });
  return { ok: true };
}

export { markTeacherNotificationsReadForThread };
