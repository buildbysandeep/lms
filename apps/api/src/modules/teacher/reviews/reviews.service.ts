import { prisma } from "../../../lib/prisma.js";
import { forbidden, notFound } from "../../../lib/errors.js";
import { assertCourseOwnership } from "../shared/course-access.service.js";

async function assertReviewOwnership(reviewId: string, teacherProfileId: string | null) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: { course: { select: { id: true, instructorId: true } } },
  });
  if (!review) throw notFound("Review not found");
  if (teacherProfileId !== null && review.course.instructorId !== teacherProfileId) {
    throw forbidden();
  }
  return review;
}

export async function listReviews(
  courseId: string,
  teacherProfileId: string | null,
  filter: { status?: "all" | "unanswered" | "five-star"; sortBy?: "newest" | "oldest" },
) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const where: Record<string, unknown> = { courseId };
  if (filter.status === "unanswered") where.teacherResponse = null;
  if (filter.status === "five-star") where.rating = 5;

  const [items, course, all] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: filter.sortBy === "oldest" ? "asc" : "desc" },
      take: 30,
      include: {
        student: {
          include: { user: { select: { name: true, avatarUrl: true } } },
        },
      },
    }),
    prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true, subtitle: true, avgRating: true, totalReviews: true },
    }),
    prisma.review.findMany({
      where: { courseId },
      select: { rating: true, status: true },
    }),
  ]);

  const approved = all.filter((r) => r.status === "APPROVED");
  const histogram: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of approved) {
    histogram[r.rating as 1 | 2 | 3 | 4 | 5] = (histogram[r.rating as 1 | 2 | 3 | 4 | 5] ?? 0) + 1;
    sum += r.rating;
  }
  const avg = approved.length ? +(sum / approved.length).toFixed(2) : 0;

  const enrollments = await prisma.enrollment.findMany({
    where: { courseId, studentId: { in: items.map((r) => r.studentId) } },
    select: { studentId: true, createdAt: true, progressPercent: true },
  });
  const enrolMap = new Map(enrollments.map((e) => [e.studentId, e]));

  return {
    course,
    summary: {
      average: avg,
      total: approved.length,
      pending: all.filter((r) => r.status === "PENDING").length,
      rejected: all.filter((r) => r.status === "REJECTED").length,
      histogram,
      sentiment: ["Architectural Clarity", "Supportive", "Deep Dive", "Well-paced"],
      topPercent: avg >= 4.8 ? 5 : avg >= 4.5 ? 10 : null,
    },
    items: items.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      status: r.status,
      teacherResponse: r.teacherResponse,
      respondedAt: r.respondedAt,
      helpfulCount: r.helpfulCount,
      createdAt: r.createdAt,
      student: {
        id: r.studentId,
        name: r.student.user.name,
        avatarUrl: r.student.user.avatarUrl,
        enrolledAt: enrolMap.get(r.studentId)?.createdAt,
        progress: enrolMap.get(r.studentId)?.progressPercent ?? 0,
      },
    })),
  };
}

export async function respondToReview(
  reviewId: string,
  teacherProfileId: string | null,
  body: string,
) {
  await assertReviewOwnership(reviewId, teacherProfileId);
  return prisma.review.update({
    where: { id: reviewId },
    data: { teacherResponse: body, respondedAt: new Date() },
  });
}

export async function clearResponse(reviewId: string, teacherProfileId: string | null) {
  await assertReviewOwnership(reviewId, teacherProfileId);
  return prisma.review.update({
    where: { id: reviewId },
    data: { teacherResponse: null, respondedAt: null },
  });
}
