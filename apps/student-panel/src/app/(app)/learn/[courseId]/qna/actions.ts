"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiPost, ApiError } from "@/lib/api";

export async function createThreadAction(formData: FormData) {
  const courseId = String(formData.get("courseId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const moduleHint = String(formData.get("moduleHint") ?? "").trim() || undefined;

  if (!title || !body) throw new Error("Title and details are required");

  let threadId: string | undefined;
  try {
    const res = await apiPost<{ thread: { id: string } }>(`/api/student/qna`, {
      courseId,
      title,
      body,
      moduleHint,
    });
    threadId = res.thread.id;
  } catch (err) {
    if (err instanceof ApiError) throw new Error(err.message);
    throw err;
  }
  revalidatePath(`/learn/${courseId}/qna`);
  redirect(`/learn/${courseId}/qna/${threadId}`);
}

export async function replyAction(threadId: string, courseId: string, body: string) {
  await apiPost(`/api/student/qna/${threadId}/reply`, { body });
  revalidatePath(`/learn/${courseId}/qna/${threadId}`);
}

export async function voteAction(threadId: string, courseId: string) {
  const res = await apiPost<{ voted: boolean }>(`/api/student/qna/${threadId}/vote`);
  revalidatePath(`/learn/${courseId}/qna`);
  revalidatePath(`/learn/${courseId}/qna/${threadId}`);
  return res;
}
