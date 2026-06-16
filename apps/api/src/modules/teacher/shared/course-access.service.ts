import { prisma } from "../../../lib/prisma.js";
import { forbidden, notFound } from "../../../lib/errors.js";

/**
 * Ownership guards for course content.
 *
 * `teacherProfileId` semantics:
 *   - string → the acting teacher; their ownership of the resource is enforced.
 *   - null   → an admin override; existence is still validated but the
 *              ownership check is skipped (admins may edit any course).
 */
export async function assertCourseOwnership(courseId: string, teacherProfileId: string | null) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, instructorId: true },
  });
  if (!course) throw notFound("Course not found");
  if (teacherProfileId !== null && course.instructorId !== teacherProfileId) {
    throw forbidden("You do not own this course");
  }
  return course;
}

export async function assertModuleOwnership(moduleId: string, teacherProfileId: string | null) {
  const mod = await prisma.courseModule.findUnique({
    where: { id: moduleId },
    include: { course: { select: { id: true, instructorId: true } } },
  });
  if (!mod) throw notFound("Module not found");
  if (teacherProfileId !== null && mod.course.instructorId !== teacherProfileId) {
    throw forbidden("Not your module");
  }
  return mod;
}

export async function assertLessonOwnership(lessonId: string, teacherProfileId: string | null) {
  const lesson = await prisma.courseLesson.findUnique({
    where: { id: lessonId },
    include: {
      module: {
        include: { course: { select: { id: true, instructorId: true } } },
      },
    },
  });
  if (!lesson) throw notFound("Lesson not found");
  if (teacherProfileId !== null && lesson.module.course.instructorId !== teacherProfileId) {
    throw forbidden("Not your lesson");
  }
  return lesson;
}
