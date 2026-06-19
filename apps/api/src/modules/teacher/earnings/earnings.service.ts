import dayjs from "dayjs";
import Stripe from "stripe";
import { prisma } from "../../../lib/prisma.js";
import { badRequest, notFound } from "../../../lib/errors.js";
import { env } from "../../../env.js";
import { safeNotifyAdmin } from "../../../lib/admin-notifications.js";

export async function getOverview(teacherProfileId: string, range: "1m" | "6m" | "1y" = "1m") {
  const tp = await prisma.teacherProfile.findUnique({ where: { id: teacherProfileId } });
  if (!tp) throw notFound();

  const courseIds = (
    await prisma.course.findMany({
      where: { instructorId: teacherProfileId },
      select: { id: true },
    })
  ).map((c) => c.id);

  const windowDays = range === "1y" ? 365 : range === "6m" ? 180 : 30;
  const since = dayjs().subtract(windowDays, "day").toDate();
  const prevSince = dayjs().subtract(windowDays * 2, "day").toDate();

  const [rangeAgg, prevAgg, allTimeAgg] = await Promise.all([
    prisma.purchase.aggregate({
      where: { courseId: { in: courseIds }, createdAt: { gte: since } },
      _sum: { amountCents: true },
    }),
    prisma.purchase.aggregate({
      where: { courseId: { in: courseIds }, createdAt: { gte: prevSince, lt: since } },
      _sum: { amountCents: true },
    }),
    prisma.purchase.aggregate({
      where: { courseId: { in: courseIds } },
      _sum: { amountCents: true },
    }),
  ]);

  const grossRange = rangeAgg._sum.amountCents ?? 0;
  const prevRange = prevAgg._sum.amountCents ?? 0;
  const growthPct = prevRange === 0 ? 0 : ((grossRange - prevRange) / prevRange) * 100;

  const instructorCents = Math.floor((grossRange * tp.sharePercent) / 100);
  const platformCents = Math.floor((grossRange * 15) / 100);
  const processingCents = grossRange - instructorCents - platformCents;

  const buckets = range === "1y" ? 12 : range === "6m" ? 6 : 30;
  const bucketUnit: "day" | "month" = range === "1m" ? "day" : "month";
  const bucketSize = range === "1m" ? 1 : 1;

  const series: { label: string; gross: number; net: number }[] = [];
  for (let i = buckets - 1; i >= 0; i--) {
    const start = dayjs().subtract(i * bucketSize, bucketUnit).startOf(bucketUnit).toDate();
    const end = dayjs().subtract((i - 1) * bucketSize, bucketUnit).startOf(bucketUnit).toDate();
    const agg = await prisma.purchase.aggregate({
      where: { courseId: { in: courseIds }, createdAt: { gte: start, lt: end } },
      _sum: { amountCents: true },
    });
    const gross = (agg._sum.amountCents ?? 0) / 100;
    const net = Math.floor(((agg._sum.amountCents ?? 0) * tp.sharePercent) / 100) / 100;
    series.push({
      label: dayjs(start).format(bucketUnit === "day" ? "MMM D" : "MMM YY"),
      gross,
      net,
    });
  }

  return {
    balance: {
      currentCents: tp.availableBalanceCents,
      pendingCents: tp.pendingBalanceCents,
      lifetimeEarningsCents: tp.totalEarningsCents || Math.floor(((allTimeAgg._sum.amountCents ?? 0) * tp.sharePercent) / 100),
      quarterGrowthPct: +growthPct.toFixed(1),
    },
    nextPayout: {
      at: tp.nextPayoutAt,
      intervalDays: tp.payoutIntervalDays,
      methodLabel: tp.payoutMethodLabel,
      methodLast4: tp.payoutAccountLast4,
    },
    revenueShare: {
      sharePercent: tp.sharePercent,
      instructorCents,
      platformCents,
      processingCents,
      grossRangeCents: grossRange,
      tier: tp.contributorTier,
    },
    series,
    range,
  };
}

export async function listPayouts(teacherProfileId: string) {
  const items = await prisma.payout.findMany({
    where: { teacherId: teacherProfileId },
    orderBy: { requestedAt: "desc" },
  });
  return items;
}

export async function requestPayout(teacherProfileId: string, amountCents: number) {
  const tp = await prisma.teacherProfile.findUnique({ where: { id: teacherProfileId } });
  if (!tp) throw notFound();
  if (amountCents <= 0) throw badRequest("Amount must be positive");
  if (amountCents > tp.availableBalanceCents)
    throw badRequest("Requested amount exceeds available balance");

  const ref = `PL-${Math.floor(Math.random() * 900000 + 100000)}`;
  const stripeKey = env.STRIPE_SECRET_KEY;

  if (stripeKey && tp.stripeConnectAccountId) {
    const stripe = new Stripe(stripeKey);
    const transfer = await stripe.transfers.create({
      amount: amountCents,
      currency: "usd",
      destination: tp.stripeConnectAccountId,
      metadata: { teacherProfileId, publicReference: ref },
    });

    const payout = await prisma.$transaction(async (tx) => {
      const p = await tx.payout.create({
        data: {
          teacherId: teacherProfileId,
          amountCents,
          method: "STRIPE",
          status: "PAID",
          referenceId: transfer.id,
          publicReference: ref,
          periodStart: dayjs().subtract(tp.payoutIntervalDays, "day").toDate(),
          periodEnd: new Date(),
          processedAt: new Date(),
        },
      });
      await tx.teacherProfile.update({
        where: { id: teacherProfileId },
        data: {
          availableBalanceCents: { decrement: amountCents },
          totalPayoutsCents: { increment: amountCents },
        },
      });
      return p;
    });
    return payout;
  }

  const payout = await prisma.payout.create({
    data: {
      teacherId: teacherProfileId,
      amountCents,
      method: "BANK_TRANSFER",
      status: "PENDING",
      publicReference: ref,
      periodStart: dayjs().subtract(tp.payoutIntervalDays, "day").toDate(),
      periodEnd: new Date(),
    },
  });
  await prisma.teacherProfile.update({
    where: { id: teacherProfileId },
    data: {
      availableBalanceCents: { decrement: amountCents },
      pendingBalanceCents: { increment: amountCents },
    },
  });
  safeNotifyAdmin({
    kind: "PAYOUT_REQUESTED",
    title: "Payout requested",
    body: `A teacher requested a payout of ₹${(amountCents / 100).toFixed(0)}`,
    href: "/payouts",
    metadata: { payoutId: payout.id, teacherProfileId, amountCents },
  });
  return payout;
}
