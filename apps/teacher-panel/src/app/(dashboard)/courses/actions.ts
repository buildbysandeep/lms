"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiDelete, apiFetch, apiPatch, apiPost } from "@/lib/api";

type CreateCoursePayload = {
  title: string;
  subtitle?: string;
  description?: string;
  categoryId?: string | null;
  thumbnailUrl?: string | null;
  priceCents?: number;
  tagLine?: string | null;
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

export async function deleteCourseAction(id: string) {
  await apiDelete(`/api/teacher/courses/${id}`);
  revalidatePath("/courses");
}

export async function publishCourseAction(id: string) {
  await apiPost(`/api/teacher/courses/${id}/publish`);
  revalidatePath(`/courses/${id}`);
  revalidatePath("/courses");
}

export async function submitCourseForReviewAction(id: string) {
  await apiPost(`/api/teacher/courses/${id}/submit-for-review`);
  revalidatePath(`/courses/${id}`);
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

export async function addLessonAction(
  moduleId: string,
  courseId: string,
  data: {
    title: string;
    description?: string;
    lessonType?: "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";
    durationMins?: number;
  },
) {
  await apiPost(`/api/teacher/modules/${moduleId}/lessons`, data);
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function updateLessonAction(
  lessonId: string,
  courseId: string,
  data: Record<string, unknown>,
) {
  await apiPatch(`/api/teacher/lessons/${lessonId}`, data);
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function deleteLessonAction(lessonId: string, courseId: string) {
  await apiDelete(`/api/teacher/lessons/${lessonId}`);
  revalidatePath(`/courses/${courseId}/curriculum`);
}

export async function fetchCategoriesAction() {
  return apiFetch<{ id: string; name: string }[]>("/api/teacher/meta/categories", {
    method: "GET",
  });
}
