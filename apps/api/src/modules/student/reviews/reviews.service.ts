import { prisma } from "../../../lib/prisma.js";
import { badRequest, notFound } from "../../../lib/errors.js";
import { requireEnrollment } from "../shared/enrollment-access.service.js";
import { syncCourseReviewStats } from "../../../lib/review-stats.js";

async function requireCompletedEnrollment(studentId: string, courseId: string) {
  const enrollment = await requireEnrollment(studentId, courseId);
  if (enrollment.status !== "COMPLETED") {
    throw badRequest("You can leave a review after completing the course");
  }
  return enrollment;
}

export async function upsert(
  studentId: string,
  input: { courseId: string; rating: number; comment?: string },
) {
  if (input.rating < 1 || input.rating > 5) throw badRequest("Rating must be 1-5");
  await requireCompletedEnrollment(studentId, input.courseId);

  const review = await prisma.review.upsert({
    where: { courseId_studentId: { courseId: input.courseId, studentId } },
    update: {
      rating: input.rating,
      comment: input.comment ?? null,
      status: "PENDING",
      moderatedAt: null,
      moderatedById: null,
    },
    create: {
      studentId,
      courseId: input.courseId,
      rating: input.rating,
      comment: input.comment ?? null,
      status: "PENDING",
    },
  });

  await syncCourseReviewStats(input.courseId);

  return review;
}

export async function getMyReview(studentId: string, courseId: string) {
  const review = await prisma.review.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
    select: {
      id: true,
      rating: true,
      comment: true,
      status: true,
      teacherResponse: true,
      respondedAt: true,
      createdAt: true,
    },
  });
  return { review };
}

export async function remove(studentId: string, courseId: string) {
  const review = await prisma.review.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
  });
  if (!review) throw notFound("Review not found");
  await prisma.review.delete({ where: { id: review.id } });

  await syncCourseReviewStats(courseId);
}
