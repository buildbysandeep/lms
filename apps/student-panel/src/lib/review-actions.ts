"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPost } from "@/lib/api";

export async function submitReviewAction(
  courseId: string,
  data: { rating: number; comment?: string },
) {
  const { review } = await apiPost<{
    review: {
      id: string;
      rating: number;
      comment: string | null;
      status: "PENDING" | "APPROVED" | "REJECTED";
    };
  }>("/api/student/reviews", {
    courseId,
    rating: data.rating,
    comment: data.comment?.trim() || undefined,
  });
  revalidatePath(`/learn/${courseId}`);
  revalidatePath(`/courses`);
  return review;
}

export async function deleteReviewAction(courseId: string) {
  await apiDelete(`/api/student/reviews/course/${courseId}`);
  revalidatePath(`/learn/${courseId}`);
}
