import dayjs from "dayjs";
import { prisma } from "../../../lib/prisma.js";
import { assertCourseOwnership } from "../shared/course-access.service.js";

export async function getCourseAnalytics(
  courseId: string,
  teacherProfileId: string | null,
  range: "30d" | "6m" = "30d",
) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      subtitle: true,
      status: true,
      avgRating: true,
      totalReviews: true,
      totalStudents: true,
      priceCents: true,
    },
  });

  const days = range === "6m" ? 180 : 30;
  const since = dayjs().subtract(days, "day").startOf("day").toDate();
  const prevSince = dayjs()
    .subtract(days * 2, "day")
    .startOf("day")
    .toDate();

  const [revenueAgg, prevRevenueAgg, enrollCount, prevEnrollCount, completed] =
    await Promise.all([
      prisma.purchase.aggregate({
        where: { courseId, createdAt: { gte: since } },
        _sum: { amountCents: true },
      }),
      prisma.purchase.aggregate({
        where: { courseId, createdAt: { gte: prevSince, lt: since } },
        _sum: { amountCents: true },
      }),
      prisma.enrollment.count({ where: { courseId, createdAt: { gte: since } } }),
      prisma.enrollment.count({
        where: { courseId, createdAt: { gte: prevSince, lt: since } },
      }),
      prisma.enrollment.count({ where: { courseId, status: "COMPLETED" } }),
    ]);

  const totalEnrollments = await prisma.enrollment.count({ where: { courseId } });
  const completionRate = totalEnrollments
    ? Math.round((completed / totalEnrollments) * 1000) / 10
    : 0;

  const revTrend = (prevRevenueAgg._sum.amountCents ?? 0) === 0
    ? 0
    : (((revenueAgg._sum.amountCents ?? 0) - (prevRevenueAgg._sum.amountCents ?? 0)) /
        (prevRevenueAgg._sum.amountCents ?? 1)) * 100;
  const enrollTrend = prevEnrollCount === 0
    ? 0
    : ((enrollCount - prevEnrollCount) / prevEnrollCount) * 100;

  const bucketCount = range === "6m" ? 6 : 4;
  const bucketDays = Math.floor(days / bucketCount);
  const growth: { label: string; enrollments: number }[] = [];
  for (let i = bucketCount - 1; i >= 0; i--) {
    const bucketStart = dayjs()
      .subtract((i + 1) * bucketDays, "day")
      .startOf("day")
      .toDate();
    const bucketEnd = dayjs().subtract(i * bucketDays, "day").startOf("day").toDate();
    const cnt = await prisma.enrollment.count({
      where: { courseId, createdAt: { gte: bucketStart, lt: bucketEnd } },
    });
    growth.push({
      label: range === "6m"
        ? dayjs(bucketStart).format("MMM")
        : `Week ${bucketCount - i}`,
      enrollments: cnt,
    });
  }

  const engagedStudents = await prisma.lessonProgress.groupBy({
    by: ["studentId"],
    where: {
      lesson: { module: { courseId } },
      OR: [{ percentWatched: { gt: 0 } }, { completedAt: { not: null } }],
    },
  });
  const engagedCount = engagedStudents.length;

  const funnel = [
    { step: "Enrolled", count: totalEnrollments, pct: totalEnrollments ? 100 : 0 },
    {
      step: "Engaged (lesson activity)",
      count: engagedCount,
      pct: totalEnrollments ? +(100 * (engagedCount / totalEnrollments)).toFixed(1) : 0,
    },
    {
      step: "Completed course",
      count: completed,
      pct: totalEnrollments ? +(100 * (completed / totalEnrollments)).toFixed(1) : 0,
    },
  ];

  const lessons = await prisma.courseLesson.findMany({
    where: { module: { courseId } },
    take: 5,
    orderBy: { createdAt: "asc" },
    include: { module: { select: { title: true } } },
  });
  const topLessons = await Promise.all(
    lessons.map(async (l) => {
      const completions = await prisma.lessonProgress.count({
        where: { lessonId: l.id, completedAt: { not: null } },
      });
      const pct = totalEnrollments
        ? Math.min(100, Math.round((completions / totalEnrollments) * 1000) / 10)
        : 0;
      return {
        id: l.id,
        title: l.title,
        moduleTitle: l.module.title,
        engagement: pct,
        rating: course?.avgRating ?? 0,
      };
    }),
  );

  const engagement = await prisma.enrollment.findMany({
    where: { courseId },
    take: 6,
    orderBy: { lastAccessedAt: "desc" },
    include: {
      student: { include: { user: { select: { name: true, avatarUrl: true } } } },
    },
  });

  return {
    course,
    range,
    kpis: {
      totalRevenueCents: revenueAgg._sum.amountCents ?? 0,
      revenueTrendPct: +revTrend.toFixed(1),
      enrollments: enrollCount,
      enrollmentTrendPct: +enrollTrend.toFixed(1),
      completionRate,
      reviewCount: course?.totalReviews ?? 0,
      avgRating: course?.avgRating ?? 0,
    },
    enrollmentGrowth: growth,
    funnel,
    topLessons,
    engagement: engagement.map((e) => ({
      name: e.student.user.name,
      avatarUrl: e.student.user.avatarUrl,
      status: e.progressPercent >= 100 ? "Finished" : e.progressPercent >= 40 ? "On Track" : "At Risk",
      progress: e.progressPercent,
      lastActive: e.lastAccessedAt,
    })),
  };
}
