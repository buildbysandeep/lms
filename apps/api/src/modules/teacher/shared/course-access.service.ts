import { prisma } from "../../../lib/prisma.js";
import { forbidden, notFound } from "../../../lib/errors.js";

export async function assertCourseOwnership(courseId: string, teacherProfileId: string) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, instructorId: true },
  });
  if (!course) throw notFound("Course not found");
  if (course.instructorId !== teacherProfileId) {
    throw forbidden("You do not own this course");
  }
  return course;
}

export async function assertModuleOwnership(moduleId: string, teacherProfileId: string) {
  const mod = await prisma.courseModule.findUnique({
    where: { id: moduleId },
    include: { course: { select: { id: true, instructorId: true } } },
  });
  if (!mod) throw notFound("Module not found");
  if (mod.course.instructorId !== teacherProfileId) throw forbidden("Not your module");
  return mod;
}

export async function assertLessonOwnership(lessonId: string, teacherProfileId: string) {
  const lesson = await prisma.courseLesson.findUnique({
    where: { id: lessonId },
    include: {
      module: {
        include: { course: { select: { id: true, instructorId: true } } },
      },
    },
  });
  if (!lesson) throw notFound("Lesson not found");
  if (lesson.module.course.instructorId !== teacherProfileId) throw forbidden("Not your lesson");
  return lesson;
}
