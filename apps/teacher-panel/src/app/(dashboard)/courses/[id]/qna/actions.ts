"use server";

import { revalidatePath } from "next/cache";
import { apiPost } from "@/lib/api";

export async function replyToThreadAction(threadId: string, courseId: string, body: string) {
  await apiPost(`/api/teacher/qna/threads/${threadId}/reply`, { body });
  revalidatePath(`/courses/${courseId}/qna`);
  revalidatePath(`/courses/${courseId}/qna/${threadId}`);
}

export async function markAnsweredAction(threadId: string, courseId: string) {
  await apiPost(`/api/teacher/qna/threads/${threadId}/mark-answered`);
  revalidatePath(`/courses/${courseId}/qna`);
  revalidatePath(`/courses/${courseId}/qna/${threadId}`);
}
