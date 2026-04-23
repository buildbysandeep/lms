import { prisma } from "../../../lib/prisma.js";
import { forbidden, notFound } from "../../../lib/errors.js";

export async function requireEnrollment(studentId: string, courseId: string) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (!enrollment) throw forbidden("You are not enrolled in this course");
  return enrollment;
}

export async function getEnrollmentOrThrow(id: string, studentId: string) {
  const enrollment = await prisma.enrollment.findUnique({ where: { id } });
  if (!enrollment || enrollment.studentId !== studentId) throw notFound("Enrollment not found");
  return enrollment;
}
