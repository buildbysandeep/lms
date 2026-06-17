"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";

export async function createAnnouncementAction(
  courseId: string,
  data: { title: string; body: string; status: "DRAFT" | "SCHEDULED" | "SENT"; scheduledAt?: string | null },
) {
  await apiPost(`/api/teacher/courses/${courseId}/announcements`, data);
  revalidatePath(`/courses/${courseId}/announcements`);
}

export async function updateAnnouncementAction(
  id: string,
  courseId: string,
  data: Record<string, unknown>,
) {
  await apiPatch(`/api/teacher/announcements/${id}`, data);
  revalidatePath(`/courses/${courseId}/announcements`);
}

export async function deleteAnnouncementAction(id: string, courseId: string) {
  await apiDelete(`/api/teacher/announcements/${id}`);
  revalidatePath(`/courses/${courseId}/announcements`);
}

export async function sendAnnouncementAction(id: string, courseId: string) {
  await apiPost(`/api/teacher/announcements/${id}/send`);
  revalidatePath(`/courses/${courseId}/announcements`);
}

export async function getAnnouncementDetailAction(id: string) {
  return apiGet<{
    id: string;
    title: string;
    body: string;
    status: string;
    sentAt: string | null;
    reach: number;
    readCount: number;
    activeLearners: number;
  }>(`/api/teacher/announcements/${id}`);
}
