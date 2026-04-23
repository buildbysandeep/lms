"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPost } from "@/lib/api";

export async function respondAction(reviewId: string, courseId: string, body: string) {
  await apiPost(`/api/teacher/reviews/${reviewId}/respond`, { body });
  revalidatePath(`/courses/${courseId}/reviews`);
}

export async function clearResponseAction(reviewId: string, courseId: string) {
  await apiDelete(`/api/teacher/reviews/${reviewId}/respond`);
  revalidatePath(`/courses/${courseId}/reviews`);
}
