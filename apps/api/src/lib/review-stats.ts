import { prisma } from "./prisma.js";

/** Recompute course avgRating/totalReviews from approved reviews only. */
export async function syncCourseReviewStats(courseId: string) {
  const agg = await prisma.review.aggregate({
    where: { courseId, status: "APPROVED" },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await prisma.course.update({
    where: { id: courseId },
    data: {
      avgRating: +(agg._avg.rating ?? 0).toFixed(2),
      totalReviews: agg._count._all,
    },
  });
}
