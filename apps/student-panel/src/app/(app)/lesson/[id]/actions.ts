"use server";

import { apiPost } from "@/lib/api";

export async function updateProgressAction(
  lessonId: string,
  input: { percentWatched?: number; lastPositionSec?: number; completed?: boolean },
) {
  const res = await apiPost<{ progressPercent: number }>(
    `/api/student/lessons/${lessonId}/progress`,
    input,
  );
  return res;
}

export async function submitQuizAction(lessonId: string, answers: number[]) {
  return apiPost<
    | { passed: false; scorePct: number; requiredPct: number }
    | { passed?: true; progressPercent: number; progress: unknown }
  >(`/api/student/lessons/${lessonId}/quiz`, { answers });
}
