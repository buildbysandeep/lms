import type { FastifyInstance } from "fastify";
import dayjs from "dayjs";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";
import { logAudit } from "../../../lib/audit.js";
import { safeNotifyTeacher } from "../../../lib/teacher-notifications.js";

export async function payoutRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async (request) => {
    const query = paginationSchema
      .extend({
        status: z.enum(["PENDING", "PROCESSING", "PAID", "REJECTED"]).optional(),
      })
      .parse(request.query);

    const where: Prisma.PayoutWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            teacher: {
              user: {
                OR: [
                  { name: { contains: query.search, mode: "insensitive" } },
                  { email: { contains: query.search, mode: "insensitive" } },
                ],
              },
            },
          }
        : {}),
    };

    const [total, rows, totals] = await Promise.all([
      prisma.payout.count({ where }),
      prisma.payout.findMany({
        where,
        orderBy: { requestedAt: "desc" },
        ...paginate(query.page, query.pageSize),
        include: {
          teacher: { include: { user: { select: { name: true, email: true, avatarUrl: true } } } },
        },
      }),
      prisma.payout.groupBy({
        by: ["status"],
        _sum: { amountCents: true },
      }),
    ]);

    const summary = totals.reduce(
      (acc, row) => ({ ...acc, [row.status]: row._sum.amountCents ?? 0 }),
      {} as Record<string, number>,
    );

    const monthStart = dayjs().startOf("month").toDate();
    const paidMTD = await prisma.payout.aggregate({
      where: { status: "PAID", processedAt: { gte: monthStart } },
      _sum: { amountCents: true },
    });

    const overdue = await prisma.payout.count({
      where: {
        status: "PENDING",
        requestedAt: { lt: dayjs().subtract(48, "hour").toDate() },
      },
    });

    return {
      ...buildListResponse(
        rows.map((p) => ({
          id: p.id,
          amountCents: p.amountCents,
          currency: p.currency,
          method: p.method,
          status: p.status,
          requestedAt: p.requestedAt,
          processedAt: p.processedAt,
          teacher: {
            id: p.teacherId,
            name: p.teacher.user.name,
            email: p.teacher.user.email,
            avatarUrl: p.teacher.user.avatarUrl,
          },
        })),
        total,
        query,
      ),
      summary: {
        totalPendingCents: summary.PENDING ?? 0,
        totalProcessingCents: summary.PROCESSING ?? 0,
        totalPaidMTDCents: paidMTD._sum.amountCents ?? 0,
        overdueCount: overdue,
      },
    };
  });

  app.post("/:id/approve", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const payout = await prisma.payout.findUnique({ where: { id } });
    if (!payout) throw notFound("Payout not found");
    const updated = await prisma.payout.update({
      where: { id },
      data: { status: "PROCESSING" },
    });
    await logAudit({
      request,
      action: "payout.approved",
      actorId: request.currentUser!.id,
      targetType: "Payout",
      targetId: id,
      metadata: { amountCents: payout.amountCents },
    });
    safeNotifyTeacher({
      teacherProfileId: payout.teacherId,
      kind: "PAYOUT_PROCESSING",
      title: "Payout approved",
      body: `Your payout of ₹${(payout.amountCents / 100).toFixed(0)} is being processed`,
      href: "/earnings",
      metadata: { payoutId: id },
    });
    return { payout: updated };
  });

  app.post("/:id/mark-paid", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const payout = await prisma.payout.findUnique({ where: { id } });
    if (!payout) throw notFound("Payout not found");
    const updated = await prisma.payout.update({
      where: { id },
      data: { status: "PAID", processedAt: new Date() },
    });
    await logAudit({
      request,
      action: "payout.paid",
      actorId: request.currentUser!.id,
      targetType: "Payout",
      targetId: id,
    });
    safeNotifyTeacher({
      teacherProfileId: payout.teacherId,
      kind: "PAYOUT_PAID",
      title: "Payout completed",
      body: `₹${(payout.amountCents / 100).toFixed(0)} has been sent to your account`,
      href: "/earnings",
      metadata: { payoutId: id },
    });
    return { payout: updated };
  });

  app.post("/:id/reject", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({ reason: z.string().optional() }).parse(request.body ?? {});
    const payout = await prisma.payout.findUnique({ where: { id } });
    if (!payout) throw notFound("Payout not found");
    const updated = await prisma.payout.update({
      where: { id },
      data: { status: "REJECTED", notes: body.reason ?? null },
    });
    await logAudit({
      request,
      action: "payout.rejected",
      actorId: request.currentUser!.id,
      targetType: "Payout",
      targetId: id,
    });
    safeNotifyTeacher({
      teacherProfileId: payout.teacherId,
      kind: "PAYOUT_REJECTED",
      title: "Payout rejected",
      body: body.reason
        ? `Your payout request was rejected: ${body.reason}`
        : "Your payout request was rejected",
      href: "/earnings",
      metadata: { payoutId: id, reason: body.reason ?? null },
    });
    return { payout: updated };
  });
}
