"use server";

import { apiGet } from "@/lib/api";

export type QnaReplyNotification = {
  threadId: string;
  threadTitle: string;
  courseId: string;
  courseTitle: string;
  unreadCount: number;
  latestReplyAt: string;
};

export async function listQnaReplyNotificationsAction() {
  return apiGet<{ unreadCount: number; items: QnaReplyNotification[] }>(
    "/api/student/qna/notifications",
  );
}

export async function getQnaReplyUnreadCountAction() {
  return apiGet<{ unreadCount: number }>("/api/student/qna/notifications/unread-count");
}
