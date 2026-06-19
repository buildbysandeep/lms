import type { Prisma, ReviewStatus } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { syncCourseReviewStats } from "../../../lib/review-stats.js";
import { safeNotifyTeacher } from "../../../lib/teacher-notifications.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";

export async function listReviews(query: {
  page: number;
  pageSize: number;
  status?: ReviewStatus;
  search?: string;
}) {
  const where: Prisma.ReviewWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { comment: { contains: query.search, mode: "insensitive" } },
            { course: { title: { contains: query.search, mode: "insensitive" } } },
            { student: { user: { name: { contains: query.search, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...paginate(query.page, query.pageSize),
      include: {
        student: { include: { user: { select: { name: true, avatarUrl: true } } } },
        course: { select: { id: true, title: true } },
      },
    }),
  ]);

  return buildListResponse(
    rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      status: r.status,
      courseId: r.courseId,
      courseTitle: r.course.title,
      studentName: r.student.user.name,
      studentAvatar: r.student.user.avatarUrl,
      createdAt: r.createdAt,
    })),
    total,
    query,
  );
}

export async function listCourseReviews(
  courseId: string,
  filter: { status?: ReviewStatus | "all"; sortBy?: "newest" | "oldest" },
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, title: true, subtitle: true, avgRating: true, totalReviews: true },
  });
  if (!course) throw notFound("Course not found");

  const where: { courseId: string; status?: ReviewStatus } = { courseId };
  if (filter.status && filter.status !== "all") where.status = filter.status;

  const [items, all, pendingCount] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: filter.sortBy === "oldest" ? "asc" : "desc" },
      take: 50,
      include: {
        student: { include: { user: { select: { name: true, avatarUrl: true, email: true } } } },
      },
    }),
    prisma.review.findMany({
      where: { courseId },
      select: { rating: true, status: true },
    }),
    prisma.review.count({ where: { courseId, status: "PENDING" } }),
  ]);

  const approved = all.filter((r) => r.status === "APPROVED");
  const histogram: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of approved) {
    histogram[r.rating as 1 | 2 | 3 | 4 | 5] = (histogram[r.rating as 1 | 2 | 3 | 4 | 5] ?? 0) + 1;
    sum += r.rating;
  }
  const avg = approved.length ? +(sum / approved.length).toFixed(2) : 0;

  return {
    course,
    summary: {
      average: avg,
      total: approved.length,
      pending: pendingCount,
      rejected: all.filter((r) => r.status === "REJECTED").length,
      histogram,
    },
    items: items.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      status: r.status,
      moderatedAt: r.moderatedAt,
      teacherResponse: r.teacherResponse,
      respondedAt: r.respondedAt,
      helpfulCount: r.helpfulCount,
      createdAt: r.createdAt,
      student: {
        id: r.studentId,
        name: r.student.user.name,
        email: r.student.user.email,
        avatarUrl: r.student.user.avatarUrl,
      },
    })),
  };
}

export async function moderateReview(
  reviewId: string,
  adminUserId: string,
  status: "APPROVED" | "REJECTED",
) {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw notFound("Review not found");

  const updated = await prisma.review.update({
    where: { id: reviewId },
    data: {
      status,
      moderatedAt: new Date(),
      moderatedById: adminUserId,
    },
  });
  await syncCourseReviewStats(review.courseId);

  const course = await prisma.course.findUnique({
    where: { id: review.courseId },
    select: { title: true, instructorId: true },
  });
  if (course) {
    safeNotifyTeacher({
      teacherProfileId: course.instructorId,
      kind: status === "APPROVED" ? "REVIEW_APPROVED" : "REVIEW_REJECTED",
      title: status === "APPROVED" ? "Review approved" : "Review rejected",
      body:
        status === "APPROVED"
          ? `A student review on ${course.title} is now public`
          : `A student review on ${course.title} was not approved`,
      href: `/courses/${review.courseId}/reviews`,
      metadata: { courseId: review.courseId, reviewId },
    });
  }

  return updated;
}
