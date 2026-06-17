"use server";

import { apiGet, apiPost } from "@/lib/api";

export type TeacherNotificationItem = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  metadata: unknown;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
};

export async function listNotificationsAction() {
  return apiGet<{ unreadCount: number; items: TeacherNotificationItem[] }>(
    "/api/teacher/notifications",
  );
}

export async function getUnreadNotificationCountAction() {
  return apiGet<{ unreadCount: number }>("/api/teacher/notifications/unread-count");
}

export async function markNotificationReadAction(id: string) {
  return apiPost<{ ok: boolean; alreadyRead: boolean }>(
    `/api/teacher/notifications/${id}/read`,
  );
}

export async function markAllNotificationsReadAction() {
  return apiPost<{ ok: boolean }>("/api/teacher/notifications/mark-all-read");
}
