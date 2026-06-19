"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiDelete, apiFetch, apiPatch, apiPost } from "@/lib/api";

type CreateCoursePayload = {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  categoryId?: string | null;
  thumbnailUrl?: string | null;
  priceCents?: number;
  tagLine?: string | null;
  learningOutcomes?: string[];
};

export async function createCourseAction(payload: CreateCoursePayload) {
  const course = await apiPost<{ id: string }>("/api/teacher/courses/", payload);
  revalidatePath("/courses");
  redirect(`/courses/${course.id}/curriculum`);
}

export async function updateCourseAction(id: string, payload: Partial<CreateCoursePayload> & { editorStep?: string }) {
  const out = await apiPatch(`/api/teacher/courses/${id}`, payload);
  revalidatePath(`/courses/${id}`);
  revalidatePath("/courses");
  return out;
}

export async function requestCourseDeletionAction(id: string) {
  await apiPost(`/api/teacher/courses/${id}/request-deletion`, {});
  revalidatePath(`/courses/${id}`);
  revalidatePath("/courses");
}

export async function publishCourseAction(id: string) {
  const res = await apiPost<{ status: string; requiresReview: boolean }>(
    `/api/teacher/courses/${id}/publish`,
  );
  revalidatePath(`/courses/${id}`);
  revalidatePath("/courses");
  return res;
}

export async function submitCourseForReviewAction(id: string) {
  await apiPost(`/api/teacher/courses/${id}/submit-for-review`);
  revalidatePath(`/courses/${id}`);
}

export type ReadinessItem = { key: string; label: string; passed: boolean };

export async function fetchReadinessAction(id: string) {
  return apiFetch<{ ready: boolean; items: ReadinessItem[]; publishedLessons: number }>(
    `/api/teacher/courses/${id}/readiness`,
    { method: "GET" },
  );
}

export async function addModuleAction(courseId: string, title: string) {
  await apiPost(`/api/teacher/courses/${courseId}/modules`, { title });
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function updateModuleAction(moduleId: string, courseId: string, data: { title?: string; order?: number }) {
  await apiPatch(`/api/teacher/modules/${moduleId}`, data);
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function deleteModuleAction(moduleId: string, courseId: string) {
  await apiDelete(`/api/teacher/modules/${moduleId}`);
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function reorderModulesAction(
  courseId: string,
  order: { id: string; order: number }[],
) {
  await apiPost(`/api/teacher/courses/${courseId}/modules/reorder`, { order });
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export type LessonPayload = {
  title?: string;
  description?: string | null;
  lessonType?: "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";
  durationMins?: number;
  videoUrl?: string | null;
  videoKey?: string | null;
  resourceUrl?: string | null;
  resourceKey?: string | null;
  captionsUrl?: string | null;
  captionsKey?: string | null;
  isPublished?: boolean;
  isPreview?: boolean;
  body?: unknown;
};

export async function addLessonAction(
  moduleId: string,
  courseId: string,
  data: LessonPayload & { title: string },
) {
  const lesson = await apiPost<{ id: string }>(
    `/api/teacher/modules/${moduleId}/lessons`,
    data,
  );
  revalidatePath(`/courses/${courseId}/curriculum`);
  return lesson;
}

export async function updateLessonAction(
  lessonId: string,
  courseId: string,
  data: LessonPayload & { order?: number },
) {
  await apiPatch(`/api/teacher/lessons/${lessonId}`, data);
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function deleteLessonAction(lessonId: string, courseId: string) {
  await apiDelete(`/api/teacher/lessons/${lessonId}`);
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function reorderLessonsAction(
  moduleId: string,
  courseId: string,
  order: { id: string; order: number }[],
) {
  await apiPost(`/api/teacher/modules/${moduleId}/lessons/reorder`, { order });
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function fetchCategoriesAction() {
  return apiFetch<{ id: string; name: string }[]>("/api/teacher/meta/categories", {
    method: "GET",
  });
}

export type TeacherSubmission = {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  submittedAt: string;
  previewUrl: string;
  downloadUrl: string;
};

export async function listLessonSubmissionsAction(lessonId: string) {
  return apiFetch<{
    lessonId: string;
    lessonTitle: string;
    submissions: TeacherSubmission[];
  }>(`/api/teacher/lessons/${lessonId}/submissions`, { method: "GET" });
}
