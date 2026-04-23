import { prisma } from "../../../lib/prisma.js";
import {
  assertCourseOwnership,
  assertLessonOwnership,
  assertModuleOwnership,
} from "../shared/course-access.service.js";

export async function getCurriculum(courseId: string, teacherProfileId: string) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      subtitle: true,
      tagLine: true,
      status: true,
      editorStep: true,
    },
  });

  const modules = await prisma.courseModule.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
    include: {
      lessons: { orderBy: { order: "asc" } },
    },
  });

  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const publishedLessons = modules.reduce(
    (acc, m) => acc + m.lessons.filter((l) => l.isPublished).length,
    0,
  );
  const readiness = totalLessons === 0 ? 0 : Math.round((publishedLessons / totalLessons) * 100);

  return {
    course,
    modules: modules.map((m) => ({
      id: m.id,
      title: m.title,
      order: m.order,
      durationMins: m.durationMins,
      lessonCount: m.lessons.length,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        description: l.description,
        order: l.order,
        durationMins: l.durationMins,
        lessonType: l.lessonType,
        isPublished: l.isPublished,
        videoUrl: l.videoUrl,
        body: l.body,
      })),
    })),
    stats: {
      totalModules: modules.length,
      totalLessons,
      publishedLessons,
      readiness,
    },
  };
}

async function recountCourse(courseId: string) {
  const modules = await prisma.courseModule.findMany({
    where: { courseId },
    include: { lessons: { select: { durationMins: true } } },
  });
  const totalModules = modules.length;
  const totalMinutes = modules.reduce(
    (acc, m) =>
      acc + m.lessons.reduce((m2, l) => m2 + l.durationMins, 0),
    0,
  );
  await prisma.course.update({
    where: { id: courseId },
    data: {
      totalModules,
      totalHours: +(totalMinutes / 60).toFixed(2),
      lastContentEditAt: new Date(),
    },
  });
}

async function recountModule(moduleId: string) {
  const lessons = await prisma.courseLesson.findMany({
    where: { moduleId },
    select: { durationMins: true },
  });
  const durationMins = lessons.reduce((a, l) => a + l.durationMins, 0);
  await prisma.courseModule.update({ where: { id: moduleId }, data: { durationMins } });
}

export async function addModule(
  courseId: string,
  teacherProfileId: string,
  data: { title: string },
) {
  await assertCourseOwnership(courseId, teacherProfileId);
  const count = await prisma.courseModule.count({ where: { courseId } });
  const mod = await prisma.courseModule.create({
    data: { courseId, title: data.title, order: count },
  });
  await recountCourse(courseId);
  return mod;
}

export async function updateModule(
  moduleId: string,
  teacherProfileId: string,
  data: { title?: string; order?: number },
) {
  const mod = await assertModuleOwnership(moduleId, teacherProfileId);
  const updated = await prisma.courseModule.update({
    where: { id: moduleId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.order !== undefined && { order: data.order }),
    },
  });
  await recountCourse(mod.course.id);
  return updated;
}

export async function deleteModule(moduleId: string, teacherProfileId: string) {
  const mod = await assertModuleOwnership(moduleId, teacherProfileId);
  await prisma.courseModule.delete({ where: { id: moduleId } });
  await recountCourse(mod.course.id);
  return { ok: true };
}

export async function reorderModules(
  courseId: string,
  teacherProfileId: string,
  order: { id: string; order: number }[],
) {
  await assertCourseOwnership(courseId, teacherProfileId);
  await prisma.$transaction(
    order.map((o) =>
      prisma.courseModule.update({ where: { id: o.id }, data: { order: o.order } }),
    ),
  );
  return { ok: true };
}

export interface LessonInput {
  title: string;
  description?: string;
  lessonType?: "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";
  durationMins?: number;
  videoUrl?: string | null;
  isPublished?: boolean;
  body?: unknown;
}

export async function addLesson(
  moduleId: string,
  teacherProfileId: string,
  data: LessonInput,
) {
  const mod = await assertModuleOwnership(moduleId, teacherProfileId);
  const count = await prisma.courseLesson.count({ where: { moduleId } });
  const lesson = await prisma.courseLesson.create({
    data: {
      moduleId,
      title: data.title,
      description: data.description,
      lessonType: data.lessonType ?? "VIDEO",
      contentType: (data.lessonType ?? "VIDEO").toLowerCase(),
      durationMins: data.durationMins ?? 0,
      videoUrl: data.videoUrl ?? null,
      isPublished: data.isPublished ?? false,
      publishedAt: data.isPublished ? new Date() : null,
      body: (data.body ?? null) as never,
      order: count,
    },
  });
  await recountModule(moduleId);
  await recountCourse(mod.course.id);
  return lesson;
}

export async function updateLesson(
  lessonId: string,
  teacherProfileId: string,
  data: Partial<LessonInput> & { order?: number },
) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);
  const updated = await prisma.courseLesson.update({
    where: { id: lessonId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.lessonType !== undefined && {
        lessonType: data.lessonType,
        contentType: data.lessonType.toLowerCase(),
      }),
      ...(data.durationMins !== undefined && { durationMins: data.durationMins }),
      ...(data.videoUrl !== undefined && { videoUrl: data.videoUrl }),
      ...(data.order !== undefined && { order: data.order }),
      ...(data.body !== undefined && { body: data.body as never }),
      ...(data.isPublished !== undefined && {
        isPublished: data.isPublished,
        publishedAt: data.isPublished ? new Date() : null,
      }),
    },
  });
  await recountModule(lesson.module.id);
  await recountCourse(lesson.module.course.id);
  return updated;
}

export async function deleteLesson(lessonId: string, teacherProfileId: string) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);
  await prisma.courseLesson.delete({ where: { id: lessonId } });
  await recountModule(lesson.module.id);
  await recountCourse(lesson.module.course.id);
  return { ok: true };
}

export async function reorderLessons(
  moduleId: string,
  teacherProfileId: string,
  order: { id: string; order: number }[],
) {
  await assertModuleOwnership(moduleId, teacherProfileId);
  await prisma.$transaction(
    order.map((o) =>
      prisma.courseLesson.update({ where: { id: o.id }, data: { order: o.order } }),
    ),
  );
  return { ok: true };
}
