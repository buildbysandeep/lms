import type { FastifyInstance } from "fastify";
import dayjs from "dayjs";
import { prisma } from "../../../lib/prisma.js";

export async function dashboardRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async () => {
    const [totalUsers, activeCourses, totalRevenue, refundCount, enrolments] = await Promise.all([
      prisma.user.count({ where: { status: { not: "SUSPENDED" } } }),
      prisma.course.count({ where: { status: "PUBLISHED" } }),
      prisma.purchase.aggregate({ _sum: { amountCents: true } }),
      prisma.enrollment.count({ where: { status: "REFUNDED" } }),
      prisma.enrollment.count(),
    ]);

    const refundRate = enrolments === 0 ? 0 : (refundCount / enrolments) * 100;

    const [pendingApprovals, pendingPayouts] = await Promise.all([
      prisma.course.count({ where: { status: "PENDING_REVIEW" } }),
      prisma.payout.count({ where: { status: "PENDING" } }),
    ]);
    const oldestApproval = await prisma.course.findFirst({
      where: { status: "PENDING_REVIEW" },
      orderBy: { submittedAt: "asc" },
    });

    const startWindow = dayjs().subtract(30, "day").startOf("day").toDate();
    const signups = await prisma.user.findMany({
      where: { createdAt: { gte: startWindow } },
      select: { createdAt: true },
    });

    const growth = Array.from({ length: 10 }, (_, idx) => {
      const bucketStart = dayjs().subtract((9 - idx) * 3, "day").startOf("day");
      const bucketEnd = bucketStart.add(3, "day");
      const count = signups.filter(
        (s) => s.createdAt >= bucketStart.toDate() && s.createdAt < bucketEnd.toDate(),
      ).length;
      return { label: bucketStart.format("MMM DD"), value: count };
    });

    const activity = await prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
    });

    return {
      kpis: {
        totalUsers,
        activeCourses,
        totalRevenueCents: totalRevenue._sum.amountCents ?? 0,
        refundRate: Number(refundRate.toFixed(2)),
      },
      alerts: {
        pendingApprovals,
        pendingPayouts,
        oldestApprovalAt: oldestApproval?.submittedAt ?? null,
        systemHealth: 94,
      },
      growth,
      activity: activity.map((a) => ({
        id: a.id,
        action: a.action,
        target: a.targetName,
        time: a.createdAt,
        actor: a.actor ? { id: a.actor.id, name: a.actor.name, avatarUrl: a.actor.avatarUrl } : null,
      })),
    };
  });
}
