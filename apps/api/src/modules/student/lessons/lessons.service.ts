import { prisma } from "../../../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../../../lib/errors.js";
import dayjs from "dayjs";
import { env } from "../../../env.js";
import { signMediaUrl } from "../../../lib/signed-media.js";
import type { Prisma } from "@prisma/client";

type QuizBody = {
  passThresholdPct?: number;
  questions?: Array<{ id: string; prompt: string; choices: string[]; correctIndex: number }>;
};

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

  return {
    lesson: {
      id: lesson.id,
      title: lesson.title,
      description: lesson.description,
      videoUrl: lesson.videoUrl ? signMediaUrl(lesson.videoUrl, lesson.id, studentId) : null,
      resourceUrl: lesson.resourceUrl,
      captionsUrl: lesson.captionsUrl
        ? signMediaUrl(lesson.captionsUrl, lesson.id, studentId)
        : null,
      durationMins: lesson.durationMins,
      lessonType: lesson.lessonType,
      body: lesson.body,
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

export async function submitQuiz(studentId: string, lessonId: string, answers: number[]) {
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

  let correct = 0;
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]!;
    if (answers[i] === q.correctIndex) correct++;
  }
  const scorePct = Math.round((correct / questions.length) * 100);
  const threshold = raw?.passThresholdPct ?? 70;
  const passed = scorePct >= threshold;

  await prisma.quizAttempt.upsert({
    where: { studentId_lessonId: { studentId, lessonId } },
    create: {
      studentId,
      lessonId,
      scorePct,
      passed,
      answers: answers as unknown as Prisma.InputJsonValue,
    },
    update: {
      scorePct,
      passed,
      answers: answers as unknown as Prisma.InputJsonValue,
    },
  });

  if (!passed) {
    return { passed: false as const, scorePct, requiredPct: threshold };
  }

  return updateProgress(studentId, lessonId, { completed: true, percentWatched: 100 });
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
