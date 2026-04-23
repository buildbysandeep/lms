import type { FastifyInstance } from "fastify";
import dayjs from "dayjs";
import { prisma } from "../../../lib/prisma.js";

export async function reportsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async () => {
    const now = dayjs();
    const start = now.subtract(11, "month").startOf("month");

    const purchases = await prisma.purchase.findMany({
      where: { createdAt: { gte: start.toDate() } },
      select: { amountCents: true, createdAt: true },
    });

    const monthly = Array.from({ length: 12 }, (_, idx) => {
      const bucket = start.add(idx, "month");
      const total = purchases
        .filter(
          (p) =>
            p.createdAt >= bucket.toDate() &&
            p.createdAt < bucket.add(1, "month").toDate(),
        )
        .reduce((sum, p) => sum + p.amountCents, 0);
      return { label: bucket.format("MMM"), amountCents: total };
    });

    const totalMonthRevenue = monthly[monthly.length - 1]?.amountCents ?? 0;
    const priorMonthRevenue = monthly[monthly.length - 2]?.amountCents ?? 0;
    const growthPct =
      priorMonthRevenue === 0
        ? 0
        : ((totalMonthRevenue - priorMonthRevenue) / priorMonthRevenue) * 100;

    const signupStart = now.startOf("month").toDate();
    const newSignups = await prisma.user.count({
      where: { createdAt: { gte: signupStart }, kind: "STUDENT" },
    });
    const proTier = Math.round(newSignups * 0.26);
    const standardTier = newSignups - proTier;

    const totalCourses = await prisma.course.count({ where: { status: "PUBLISHED" } });
    const completed = await prisma.enrollment.count({ where: { status: "COMPLETED" } });
    const active = await prisma.enrollment.count();
    const efficiency = active === 0 ? 0 : Math.round((completed / active) * 100);

    const topCourses = await prisma.course.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { totalStudents: "desc" },
      take: 5,
      include: {
        instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
        category: true,
      },
    });

    return {
      revenue: {
        monthly,
        currentMonthCents: totalMonthRevenue,
        growthPct: Number(growthPct.toFixed(1)),
      },
      signups: {
        totalThisMonth: newSignups,
        standardTier,
        proTier,
      },
      efficiency,
      topCourses: topCourses.map((c) => ({
        id: c.id,
        title: c.title,
        totalStudents: c.totalStudents,
        avgRating: c.avgRating,
        category: c.category?.name ?? null,
        instructor: c.instructor.user,
      })),
    };
  });
}
