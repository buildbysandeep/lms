import { prisma } from "../../../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../../../lib/errors.js";
import dayjs from "dayjs";
import { env } from "../../../env.js";
import { signMediaUrl, signPlaybackToken } from "../../../lib/signed-media.js";
import { publicUrl } from "../../../lib/media.js";
import { resolveLessonVideoPlayback } from "../../../lib/lesson-video-playback.js";
import {
  parseAssignmentBody,
  resolveLessonResources,
  resolveSubmissionUrls,
  isExtensionAllowed,
} from "../../../lib/lesson-resources.js";
import type { Prisma } from "@prisma/client";

type QuizQuestionType = "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER";

type QuizQuestion = {
  id: string;
  type?: QuizQuestionType;
  prompt: string;
  choices?: string[];
  correctIndex?: number;
  correctText?: string;
  explanation?: string;
};

type QuizBody = {
  passThresholdPct?: number;
  maxAttempts?: number;
  timeLimitMins?: number;
  questions?: QuizQuestion[];
};

/**
 * Strip all answer keys (correctIndex / correctText / explanation) from a quiz
 * body before it is ever sent to the client. The student only receives the
 * prompt + choices; grading happens server-side in `submitQuiz`.
 */
function sanitizeQuizBodyForClient(body: unknown): {
  passThresholdPct: number;
  maxAttempts: number | null;
  timeLimitMins: number | null;
  questions: Array<{ id: string; type: QuizQuestionType; prompt: string; choices: string[] }>;
} | null {
  if (!body || typeof body !== "object") return null;
  const o = body as QuizBody;
  if (!Array.isArray(o.questions) || o.questions.length === 0) return null;
  return {
    passThresholdPct: o.passThresholdPct ?? 70,
    maxAttempts: o.maxAttempts ?? null,
    timeLimitMins: o.timeLimitMins ?? null,
    questions: o.questions.map((q) => ({
      id: q.id,
      type: q.type ?? "MCQ",
      prompt: q.prompt,
      choices: Array.isArray(q.choices) ? q.choices : [],
    })),
  };
}

/**
 * Resolve a lesson media field to a servable URL.
 *  - If an R2 object key exists, issue a short-lived playback-proxy URL
 *    (`/api/media/playback/:token`) so private course media is access-gated.
 *  - Otherwise fall back to the legacy absolute URL (optionally HMAC-signed
 *    when it sits behind MEDIA_SIGNING_BASE_URL).
 */
function resolveLessonMediaUrl(
  media: { key: string | null; url: string | null },
  lessonId: string,
  subjectId: string,
): string | null {
  if (media.key) {
    const token = signPlaybackToken({ key: media.key, lessonId, subjectId });
    const base = env.API_PUBLIC_URL.replace(/\/$/, "");
    return `${base}/api/media/playback/${token}`;
  }
  if (media.url) {
    // Public CDN passthrough or legacy signed URL.
    return signMediaUrl(media.url, lessonId, subjectId) ?? media.url;
  }
  return null;
}

// Re-exported for potential reuse (e.g. teacher preview).
export { publicUrl };

async function awardCertificate(studentId: string, courseId: string) {
  const existing = await prisma.certificate.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) return;

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return;

  const certificateNumber = `EX-${dayjs().format("YYYY")}-${Math.floor(Math.random() * 100000)
    .toString()
    .padStart(5, "0")}`;

  const cert = await prisma.certificate.create({
    data: {
      studentId,
      courseId,
      certificateNumber,
      title: course.title,
      skills: [],
    },
  });
  const base = env.API_PUBLIC_URL.replace(/\/$/, "");
  const shareUrl = `${base}/api/public/certificates/verify?number=${encodeURIComponent(certificateNumber)}`;
  const pdfUrl = `${base}/api/student/certificates/${cert.id}/pdf`;
  await prisma.certificate.update({
    where: { id: cert.id },
    data: { shareUrl, pdfUrl },
  });
}

export async function getLesson(studentId: string, lessonId: string) {
  const lesson = await prisma.courseLesson.findUnique({
    where: { id: lessonId },
    include: {
      module: {
        include: {
          course: {
            include: {
              instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
              modules: {
                orderBy: { order: "asc" },
                include: { lessons: { orderBy: { order: "asc" } } },
              },
            },
          },
        },
      },
    },
  });
  if (!lesson) throw notFound("Lesson not found");
  const course = lesson.module.course;

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId: course.id } },
  });
  if (!enrollment && !lesson.isPreview) throw forbidden("You must be enrolled in this course");

  // Flatten for prev/next navigation
  const flat: Array<{ id: string; title: string; moduleTitle: string; order: number; moduleOrder: number }> = [];
  course.modules.forEach((m) => {
    m.lessons
      .filter((l) => l.isPublished)
      .forEach((l) => flat.push({ id: l.id, title: l.title, moduleTitle: m.title, order: l.order, moduleOrder: m.order }));
  });
  flat.sort((a, b) => a.moduleOrder - b.moduleOrder || a.order - b.order);
  const currentIdx = flat.findIndex((f) => f.id === lessonId);
  const prev = currentIdx > 0 ? flat[currentIdx - 1] : null;
  const next = currentIdx >= 0 && currentIdx < flat.length - 1 ? flat[currentIdx + 1] : null;

  const progress = await prisma.lessonProgress.findUnique({
    where: { studentId_lessonId: { studentId, lessonId } },
  });

  const allProgress = await prisma.lessonProgress.findMany({
    where: { studentId, lesson: { module: { courseId: course.id } } },
  });
  const progressMap = new Map(allProgress.map((p) => [p.lessonId, p]));

  // For QUIZ lessons: never ship answer keys. Send a sanitized body and the
  // student's attempt state (so the UI can show attempts-left / disable submit).
  let safeBody: unknown = lesson.body;
  let quizState:
    | {
        passThresholdPct: number;
        maxAttempts: number | null;
        timeLimitMins: number | null;
        attemptsUsed: number;
        attemptsLeft: number | null;
        locked: boolean;
        lastScorePct: number | null;
        passed: boolean;
      }
    | null = null;
  if (lesson.lessonType === "QUIZ") {
    const sanitized = sanitizeQuizBodyForClient(lesson.body);
    safeBody = sanitized;
    if (sanitized) {
      const attempt = await prisma.quizAttempt.findUnique({
        where: { studentId_lessonId: { studentId, lessonId } },
      });
      const used = attempt?.attemptCount ?? 0;
      const max = sanitized.maxAttempts;
      quizState = {
        passThresholdPct: sanitized.passThresholdPct,
        maxAttempts: max,
        timeLimitMins: sanitized.timeLimitMins,
        attemptsUsed: used,
        attemptsLeft: max != null ? Math.max(0, max - used) : null,
        locked: Boolean(max != null && used >= max && !attempt?.passed),
        lastScorePct: attempt?.scorePct ?? null,
        passed: attempt?.passed ?? false,
      };
    }
  }

  // Resolve playable URLs for video lessons (signed HLS, CDN MP4, or R2 proxy).
  let hlsUrl: string | null = null;
  let videoUrl: string | null = null;
  let videoStatus = lesson.videoStatus ?? null;
  let videoPosterUrl = lesson.videoPosterUrl ?? null;

  if (lesson.lessonType === "VIDEO") {
    const playback = await resolveLessonVideoPlayback(
      {
        id: lesson.id,
        videoAssetId: lesson.videoAssetId,
        videoStreamUid: lesson.videoStreamUid,
        videoHlsUrl: lesson.videoHlsUrl,
        videoStatus: lesson.videoStatus,
        videoKey: lesson.videoKey,
        videoUrl: lesson.videoUrl,
        videoPosterUrl: lesson.videoPosterUrl,
      },
      studentId,
    );
    hlsUrl = playback.hlsUrl;
    videoUrl = playback.videoUrl;
    videoStatus = playback.status ?? lesson.videoStatus ?? null;
    videoPosterUrl = playback.posterUrl ?? lesson.videoPosterUrl ?? null;
  }

  const resources = await resolveLessonResources(
    {
      id: lesson.id,
      resourceKey: lesson.resourceKey,
      resourceUrl: lesson.resourceUrl,
    },
    studentId,
  );

  const assignment = lesson.lessonType === "ASSIGNMENT" ? parseAssignmentBody(lesson.body) : null;

  const existingSubmission = await prisma.lessonSubmission.findUnique({
    where: { studentId_lessonId: { studentId, lessonId } },
    include: { asset: true },
  });
  let submission: {
    id: string;
    fileName: string;
    contentType: string;
    sizeBytes: number;
    submittedAt: string;
    previewUrl: string;
    downloadUrl: string;
  } | null = null;
  if (existingSubmission?.asset) {
    const urls = await resolveSubmissionUrls(lesson.id, studentId, {
      key: existingSubmission.asset.key,
      fileName: existingSubmission.fileName,
    });
    submission = {
      id: existingSubmission.id,
      fileName: existingSubmission.fileName,
      contentType: existingSubmission.contentType,
      sizeBytes: existingSubmission.sizeBytes,
      submittedAt: existingSubmission.submittedAt.toISOString(),
      ...urls,
    };
  }

  return {
    lesson: {
      id: lesson.id,
      title: lesson.title,
      description: lesson.description,
      videoUrl,
      hlsUrl,
      videoPosterUrl,
      videoStatus,
      resources,
      assignment,
      submission,
      captionsUrl: resolveLessonMediaUrl(
        { key: lesson.captionsKey, url: lesson.captionsUrl },
        lesson.id,
        studentId,
      ),
      durationMins: lesson.durationMins,
      lessonType: lesson.lessonType,
      body: safeBody,
      quizState,
    },
    progress: progress
      ? {
          percentWatched: progress.percentWatched,
          lastPositionSec: progress.lastPositionSec,
          completedAt: progress.completedAt,
        }
      : null,
    module: {
      id: lesson.module.id,
      title: lesson.module.title,
    },
    course: {
      id: course.id,
      slug: course.slug,
      title: course.title,
      thumbnailUrl: course.thumbnailUrl,
      instructor: {
        name: course.instructor.user.name,
        avatarUrl: course.instructor.user.avatarUrl,
      },
    },
    outline: course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      lessons: m.lessons
        .filter((l) => l.isPublished)
        .map((l) => {
          const p = progressMap.get(l.id);
          return {
            id: l.id,
            title: l.title,
            durationMins: l.durationMins,
            lessonType: l.lessonType,
            completed: !!p?.completedAt,
            percentWatched: p?.percentWatched ?? 0,
          };
        }),
    })),
    prev,
    next,
  };
}

export async function submitAssignment(studentId: string, lessonId: string, assetId: string) {
  const lesson = await prisma.courseLesson.findUnique({
    where: { id: lessonId },
    include: { module: { select: { courseId: true } } },
  });
  if (!lesson) throw notFound("Lesson not found");
  if (lesson.lessonType !== "ASSIGNMENT") throw badRequest("This lesson is not an assignment");

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId: lesson.module.courseId } },
  });
  if (!enrollment && !lesson.isPreview) throw forbidden("You must be enrolled in this course");

  const student = await prisma.studentProfile.findUnique({
    where: { id: studentId },
    select: { userId: true },
  });
  if (!student) throw notFound("Student not found");

  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!asset || asset.kind !== "SUBMISSION") {
    throw badRequest("Invalid submission file");
  }
  if (asset.status !== "READY") {
    throw badRequest(
      asset.status === "SCANNING"
        ? "File is still being scanned — try again in a few seconds"
        : "Submission file is not ready yet",
    );
  }
  if (asset.ownerUserId && asset.ownerUserId !== student.userId) {
    throw forbidden("This file belongs to another user");
  }

  const assignment = parseAssignmentBody(lesson.body);
  const fileName = asset.originalName ?? "submission";
  if (!isExtensionAllowed(fileName, assignment?.allowedTypes)) {
    throw badRequest("This file type is not allowed for this assignment");
  }

  const row = await prisma.lessonSubmission.upsert({
    where: { studentId_lessonId: { studentId, lessonId } },
    create: {
      studentId,
      lessonId,
      assetId: asset.id,
      fileName,
      contentType: asset.contentType,
      sizeBytes: asset.sizeBytes,
    },
    update: {
      assetId: asset.id,
      fileName,
      contentType: asset.contentType,
      sizeBytes: asset.sizeBytes,
      submittedAt: new Date(),
    },
  });

  const urls = await resolveSubmissionUrls(lessonId, studentId, {
    key: asset.key,
    fileName: row.fileName,
  });

  return {
    id: row.id,
    fileName: row.fileName,
    contentType: row.contentType,
    sizeBytes: row.sizeBytes,
    submittedAt: row.submittedAt.toISOString(),
    ...urls,
  };
}

export type ProgressInput = {
  percentWatched?: number;
  lastPositionSec?: number;
  completed?: boolean;
};

export async function updateProgress(studentId: string, lessonId: string, input: ProgressInput) {
  const lesson = await prisma.courseLesson.findUnique({
    where: { id: lessonId },
    include: { module: { select: { courseId: true } } },
  });
  if (!lesson) throw notFound("Lesson not found");
  const courseId = lesson.module.courseId;

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (!enrollment) throw forbidden("You must be enrolled to track progress");

  const pctRaw = input.percentWatched ?? 0;
  const pct = Math.max(0, Math.min(100, Math.round(pctRaw)));
  const wasCompleted = !!(await prisma.lessonProgress.findUnique({
    where: { studentId_lessonId: { studentId, lessonId } },
  }))?.completedAt;

  const markComplete = input.completed === true || pct >= 95;

  const progress = await prisma.lessonProgress.upsert({
    where: { studentId_lessonId: { studentId, lessonId } },
    update: {
      percentWatched: pct,
      lastPositionSec: input.lastPositionSec ?? undefined,
      completedAt: markComplete ? new Date() : undefined,
    },
    create: {
      studentId,
      lessonId,
      percentWatched: pct,
      lastPositionSec: input.lastPositionSec ?? 0,
      completedAt: markComplete ? new Date() : null,
    },
  });

  // Recompute enrollment-level progress
  const [totalPublished, completedCount] = await Promise.all([
    prisma.courseLesson.count({
      where: { module: { courseId }, isPublished: true },
    }),
    prisma.lessonProgress.count({
      where: { studentId, completedAt: { not: null }, lesson: { module: { courseId } } },
    }),
  ]);
  const newProgressPct = totalPublished === 0 ? 0 : Math.round((completedCount / totalPublished) * 100);

  await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: {
      progressPercent: newProgressPct,
      completedUnits: completedCount,
      totalUnits: totalPublished,
      lastAccessedAt: new Date(),
      status: newProgressPct >= 100 ? "COMPLETED" : enrollment.status,
    },
  });

  // Update streak + XP if newly completed
  if (markComplete && !wasCompleted) {
    await bumpStreakAndXp(studentId, 50, lesson.title, courseId);
    // Award certificate if course now complete
    if (newProgressPct >= 100) {
      const course = await prisma.course.findUnique({ where: { id: courseId } });
      await awardCertificate(studentId, courseId);
      await prisma.activityEvent.create({
        data: {
          studentId,
          type: "COURSE_COMPLETED",
          title: `Completed ${course?.title ?? "course"}`,
        },
      });
    }
  }

  return { progress, progressPercent: newProgressPct };
}

async function bumpStreakAndXp(
  studentId: string,
  xp: number,
  lessonTitle: string,
  courseId: string,
) {
  const profile = await prisma.studentProfile.findUnique({ where: { id: studentId } });
  if (!profile) return;
  const today = dayjs().startOf("day");
  const last = profile.lastActivityDate ? dayjs(profile.lastActivityDate).startOf("day") : null;
  let newStreak = profile.streakDays;
  if (!last) newStreak = 1;
  else if (today.diff(last, "day") === 0) newStreak = profile.streakDays;
  else if (today.diff(last, "day") === 1) newStreak = profile.streakDays + 1;
  else newStreak = 1;

  const longest = Math.max(profile.longestStreak, newStreak);

  await prisma.studentProfile.update({
    where: { id: studentId },
    data: {
      totalXP: { increment: xp },
      weeklyXP: { increment: xp },
      streakDays: newStreak,
      longestStreak: longest,
      lastActivityDate: today.toDate(),
    },
  });

  await prisma.activityEvent.create({
    data: {
      studentId,
      type: "LESSON_COMPLETED",
      title: `Completed lesson: ${lessonTitle}`,
      details: `Earned ${xp} XP`,
      metadata: { courseId, xp } as never,
    },
  });
}

/** Grade a single question server-side. Answers can be a choice index or text. */
function gradeQuestion(q: QuizQuestion, answer: unknown): boolean {
  const type = q.type ?? "MCQ";
  if (type === "SHORT_ANSWER") {
    const expected = (q.correctText ?? "").trim().toLowerCase();
    const given = typeof answer === "string" ? answer.trim().toLowerCase() : "";
    return expected.length > 0 && given === expected;
  }
  // MCQ / TRUE_FALSE — answer is the selected choice index.
  const idx = typeof answer === "number" ? answer : Number(answer);
  return Number.isInteger(idx) && idx === q.correctIndex;
}

/**
 * Begin (or resume) a quiz attempt — records `startedAt` so the server can
 * enforce the time limit independently of the client clock. Returns the
 * deadline (if any) and remaining attempts.
 */
export async function startQuiz(studentId: string, lessonId: string) {
  const lesson = await prisma.courseLesson.findUnique({
    where: { id: lessonId },
    include: { module: { select: { courseId: true } } },
  });
  if (!lesson) throw notFound("Lesson not found");
  if (lesson.lessonType !== "QUIZ") throw badRequest("Not a quiz lesson");

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId: lesson.module.courseId } },
  });
  if (!enrollment) throw forbidden("You must be enrolled");

  const raw = lesson.body as QuizBody | null;
  const maxAttempts = raw?.maxAttempts ?? null;
  const timeLimitMins = raw?.timeLimitMins ?? null;

  const existing = await prisma.quizAttempt.findUnique({
    where: { studentId_lessonId: { studentId, lessonId } },
  });
  const used = existing?.attemptCount ?? 0;
  if (existing?.passed) {
    return { alreadyPassed: true as const, attemptsUsed: used, scorePct: existing.scorePct };
  }
  if (maxAttempts != null && used >= maxAttempts) {
    throw badRequest("No attempts remaining for this quiz");
  }

  const startedAt = new Date();
  await prisma.quizAttempt.upsert({
    where: { studentId_lessonId: { studentId, lessonId } },
    create: {
      studentId,
      lessonId,
      scorePct: 0,
      passed: false,
      answers: [] as unknown as Prisma.InputJsonValue,
      attemptCount: 0,
      startedAt,
    },
    update: { startedAt },
  });

  const deadline = timeLimitMins ? new Date(startedAt.getTime() + timeLimitMins * 60_000) : null;
  return {
    alreadyPassed: false as const,
    startedAt,
    deadline,
    timeLimitMins,
    attemptsUsed: used,
    attemptsLeft: maxAttempts != null ? Math.max(0, maxAttempts - used) : null,
  };
}

export type QuizAnswer = number | string;

export async function submitQuiz(studentId: string, lessonId: string, answers: QuizAnswer[]) {
  const lesson = await prisma.courseLesson.findUnique({
    where: { id: lessonId },
    include: { module: { select: { courseId: true } } },
  });
  if (!lesson) throw notFound("Lesson not found");
  if (lesson.lessonType !== "QUIZ") throw badRequest("Not a quiz lesson");

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId: lesson.module.courseId } },
  });
  if (!enrollment) throw forbidden("You must be enrolled");

  const raw = lesson.body as QuizBody | null;
  const questions = raw?.questions ?? [];
  if (!questions.length) throw badRequest("Quiz is not configured for this lesson");

  const threshold = raw?.passThresholdPct ?? 70;
  const maxAttempts = raw?.maxAttempts ?? null;
  const timeLimitMins = raw?.timeLimitMins ?? null;

  const prior = await prisma.quizAttempt.findUnique({
    where: { studentId_lessonId: { studentId, lessonId } },
  });

  // Already passed → idempotent, don't burn attempts.
  if (prior?.passed) {
    return {
      passed: true as const,
      scorePct: prior.scorePct,
      requiredPct: threshold,
      alreadyPassed: true as const,
    };
  }

  // Enforce attempt limit server-side.
  const used = prior?.attemptCount ?? 0;
  if (maxAttempts != null && used >= maxAttempts) {
    throw badRequest("No attempts remaining for this quiz");
  }

  // Enforce time limit server-side using the recorded startedAt.
  let timeExpired = false;
  if (timeLimitMins != null && prior?.startedAt) {
    const elapsedMs = Date.now() - prior.startedAt.getTime();
    // Allow a small grace for network latency.
    if (elapsedMs > timeLimitMins * 60_000 + 5_000) timeExpired = true;
  }

  // Grade server-side (answer keys never left the server).
  const results = questions.map((q, i) => {
    const isCorrect = timeExpired ? false : gradeQuestion(q, answers[i]);
    return {
      id: q.id,
      correct: isCorrect,
      // Explanations + correct answer are revealed only AFTER submitting.
      explanation: q.explanation ?? null,
      correctIndex: q.correctIndex ?? null,
      correctText: q.correctText ?? null,
    };
  });
  const correctCount = results.filter((r) => r.correct).length;
  const scorePct = timeExpired ? 0 : Math.round((correctCount / questions.length) * 100);
  const passed = !timeExpired && scorePct >= threshold;

  const attemptCount = used + 1;
  await prisma.quizAttempt.upsert({
    where: { studentId_lessonId: { studentId, lessonId } },
    create: {
      studentId,
      lessonId,
      scorePct,
      passed,
      answers: answers as unknown as Prisma.InputJsonValue,
      attemptCount,
      lastAttemptAt: new Date(),
    },
    update: {
      scorePct,
      passed,
      answers: answers as unknown as Prisma.InputJsonValue,
      attemptCount,
      lastAttemptAt: new Date(),
      startedAt: null, // reset the clock for any subsequent attempt
    },
  });

  const attemptsLeft = maxAttempts != null ? Math.max(0, maxAttempts - attemptCount) : null;

  if (!passed) {
    return {
      passed: false as const,
      scorePct,
      requiredPct: threshold,
      timeExpired,
      attemptsUsed: attemptCount,
      attemptsLeft,
      results, // per-question correctness + explanations, revealed post-submit
    };
  }

  const progress = await updateProgress(studentId, lessonId, {
    completed: true,
    percentWatched: 100,
  });
  return {
    passed: true as const,
    scorePct,
    requiredPct: threshold,
    attemptsUsed: attemptCount,
    attemptsLeft,
    results,
    progressPercent: progress.progressPercent,
  };
}

export async function resume(studentId: string, courseId: string) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!course) throw notFound("Course not found");

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (!enrollment) throw forbidden("Not enrolled");

  const allProgress = await prisma.lessonProgress.findMany({ where: { studentId } });
  const byLesson = new Map(allProgress.map((p) => [p.lessonId, p]));
  for (const m of course.modules) {
    for (const l of m.lessons) {
      if (!l.isPublished) continue;
      const p = byLesson.get(l.id);
      if (!p?.completedAt) return { lessonId: l.id };
    }
  }
  const firstLesson = course.modules[0]?.lessons[0];
  if (!firstLesson) throw badRequest("No lessons available");
  return { lessonId: firstLesson.id };
}
