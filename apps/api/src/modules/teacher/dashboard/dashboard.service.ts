import dayjs from "dayjs";
import { prisma } from "../../../lib/prisma.js";

export async function getDashboard(teacherProfileId: string) {
  const courses = await prisma.course.findMany({
    where: { instructorId: teacherProfileId },
    select: { id: true, title: true, avgRating: true, totalReviews: true, totalStudents: true, status: true },
  });
  const courseIds = courses.map((c) => c.id);

  const profile = await prisma.teacherProfile.findUnique({
    where: { id: teacherProfileId },
    select: { publicDisabled: true, profilePublic: true },
  });

  const now = new Date();
  const thirtyAgo = dayjs(now).subtract(30, "day").toDate();
  const sixtyAgo = dayjs(now).subtract(60, "day").toDate();

  const [recent30, prev30, activeEnrollments] = await Promise.all([
    prisma.purchase.aggregate({
      where: { courseId: { in: courseIds }, createdAt: { gte: thirtyAgo } },
      _sum: { amountCents: true },
      _count: true,
    }),
    prisma.purchase.aggregate({
      where: {
        courseId: { in: courseIds },
        createdAt: { gte: sixtyAgo, lt: thirtyAgo },
      },
      _sum: { amountCents: true },
      _count: true,
    }),
    prisma.enrollment.count({
      where: { courseId: { in: courseIds }, status: "ACTIVE" },
    }),
  ]);

  const revenue30 = recent30._sum.amountCents ?? 0;
  const revenuePrev = prev30._sum.amountCents ?? 0;
  const revenueTrendPct = revenuePrev === 0 ? 0 : ((revenue30 - revenuePrev) / revenuePrev) * 100;

  const weighted = courses.reduce(
    (acc, c) => {
      if (!c.totalReviews) return acc;
      return { sum: acc.sum + c.avgRating * c.totalReviews, count: acc.count + c.totalReviews };
    },
    { sum: 0, count: 0 },
  );
  const avgRating = weighted.count ? +(weighted.sum / weighted.count).toFixed(2) : 0;

  const revenueByDay: { date: string; revenue: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const day = dayjs(now).subtract(i, "day");
    const next = day.add(1, "day");
    const agg = await prisma.purchase.aggregate({
      where: {
        courseId: { in: courseIds },
        createdAt: { gte: day.startOf("day").toDate(), lt: next.startOf("day").toDate() },
      },
      _sum: { amountCents: true },
    });
    revenueByDay.push({
      date: day.format("YYYY-MM-DD"),
      revenue: (agg._sum.amountCents ?? 0) / 100,
    });
  }

  const recentSales = await prisma.purchase.findMany({
    where: { courseId: { in: courseIds } },
    orderBy: { createdAt: "desc" },
    take: 6,
    include: {
      course: { select: { title: true } },
      student: { include: { user: { select: { name: true, avatarUrl: true, email: true } } } },
    },
  });

  const transactions = await prisma.purchase.findMany({
    where: { courseId: { in: courseIds } },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      course: { select: { title: true } },
      student: { include: { user: { select: { name: true, avatarUrl: true, email: true } } } },
    },
  });

  return {
    moderation: {
      publicDisabled: profile?.publicDisabled ?? false,
      profilePublic: profile?.profilePublic ?? true,
    },
    kpis: {
      totalRevenueCents: courses.length
        ? (await prisma.purchase.aggregate({
            where: { courseId: { in: courseIds } },
            _sum: { amountCents: true },
          }))._sum.amountCents ?? 0
        : 0,
      revenueTrendPct: +revenueTrendPct.toFixed(1),
      activeStudents: activeEnrollments,
      avgRating,
      courseCount: courses.length,
      publishedCount: courses.filter((c) => c.status === "PUBLISHED").length,
    },
    revenueByDay,
    recentSales: recentSales.map((s) => ({
      id: s.id,
      studentName: s.student.user.name,
      avatarUrl: s.student.user.avatarUrl,
      courseTitle: s.course?.title ?? s.productName,
      amountCents: s.amountCents,
      createdAt: s.createdAt,
    })),
    transactions: transactions.map((t) => ({
      id: t.id,
      studentName: t.student.user.name,
      studentEmail: t.student.user.email,
      avatarUrl: t.student.user.avatarUrl,
      courseTitle: t.course?.title ?? t.productName,
      amountCents: t.amountCents,
      status: "Success",
      createdAt: t.createdAt,
    })),
  };
}
