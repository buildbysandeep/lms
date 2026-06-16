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

export type QuizQuestionResult = {
  id: string;
  correct: boolean;
  explanation: string | null;
  correctIndex: number | null;
  correctText: string | null;
};

export type QuizSubmitResult =
  | {
      passed: false;
      scorePct: number;
      requiredPct: number;
      timeExpired?: boolean;
      attemptsUsed?: number;
      attemptsLeft?: number | null;
      results?: QuizQuestionResult[];
    }
  | {
      passed: true;
      scorePct: number;
      requiredPct: number;
      alreadyPassed?: boolean;
      attemptsUsed?: number;
      attemptsLeft?: number | null;
      results?: QuizQuestionResult[];
      progressPercent?: number;
    };

export async function submitQuizAction(lessonId: string, answers: Array<number | string>) {
  return apiPost<QuizSubmitResult>(`/api/student/lessons/${lessonId}/quiz`, { answers });
}

export type QuizStartResult =
  | { alreadyPassed: true; attemptsUsed: number; scorePct: number }
  | {
      alreadyPassed: false;
      startedAt: string;
      deadline: string | null;
      timeLimitMins: number | null;
      attemptsUsed: number;
      attemptsLeft: number | null;
    };

export async function startQuizAction(lessonId: string) {
  return apiPost<QuizStartResult>(`/api/student/lessons/${lessonId}/quiz/start`, {});
}

export type LessonSubmission = {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  submittedAt: string;
  previewUrl: string;
  downloadUrl: string;
};

export async function submitAssignmentAction(lessonId: string, assetId: string) {
  return apiPost<LessonSubmission>(`/api/student/lessons/${lessonId}/submission`, { assetId });
}
