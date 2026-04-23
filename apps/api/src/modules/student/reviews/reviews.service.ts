import { prisma } from "../../../lib/prisma.js";
import { badRequest, notFound } from "../../../lib/errors.js";
import { requireEnrollment } from "../shared/enrollment-access.service.js";

export async function upsert(
  studentId: string,
  input: { courseId: string; rating: number; comment?: string },
) {
  if (input.rating < 1 || input.rating > 5) throw badRequest("Rating must be 1-5");
  await requireEnrollment(studentId, input.courseId);

  const review = await prisma.review.upsert({
    where: { courseId_studentId: { courseId: input.courseId, studentId } },
    update: { rating: input.rating, comment: input.comment ?? null },
    create: {
      studentId,
      courseId: input.courseId,
      rating: input.rating,
      comment: input.comment ?? null,
    },
  });

  const agg = await prisma.review.aggregate({
    where: { courseId: input.courseId },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await prisma.course.update({
    where: { id: input.courseId },
    data: {
      avgRating: agg._avg.rating ?? 0,
      totalReviews: agg._count._all,
    },
  });

  return review;
}

export async function getMyReview(studentId: string, courseId: string) {
  const review = await prisma.review.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
  });
  return { review };
}

export async function remove(studentId: string, courseId: string) {
  const review = await prisma.review.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
  });
  if (!review) throw notFound("Review not found");
  await prisma.review.delete({ where: { id: review.id } });

  const agg = await prisma.review.aggregate({
    where: { courseId },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await prisma.course.update({
    where: { id: courseId },
    data: {
      avgRating: agg._avg.rating ?? 0,
      totalReviews: agg._count._all,
    },
  });
}
