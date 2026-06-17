"use server";

import { revalidatePath } from "next/cache";
import { apiGet, apiPost } from "@/lib/api";

export type StudentAnnouncementItem = {
  id: string;
  title: string;
  sentAt: string | null;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  isRead: boolean;
  readAt: string | null;
};

export type StudentAnnouncementDetail = StudentAnnouncementItem & {
  body: string;
};

export async function listAnnouncementsAction() {
  return apiGet<{ unreadCount: number; items: StudentAnnouncementItem[] }>(
    "/api/student/announcements",
  );
}

export async function getAnnouncementAction(id: string) {
  return apiGet<StudentAnnouncementDetail>(`/api/student/announcements/${id}`);
}

export async function markAnnouncementReadAction(id: string, courseId?: string) {
  const result = await apiPost<{ readAt: string; alreadyRead: boolean; courseId?: string }>(
    `/api/student/announcements/${id}/read`,
    {},
  );
  if (courseId) revalidatePath(`/learn/${courseId}`);
  return result;
}

export async function getUnreadAnnouncementCountAction() {
  return apiGet<{ unreadCount: number }>("/api/student/announcements/unread-count");
}
