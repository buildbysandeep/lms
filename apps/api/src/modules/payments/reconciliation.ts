/**
 * Payment reconciliation sweep.
 *
 * Handles the "paid but tab closed / network dropped before redirect" case:
 * for every PENDING purchase older than a small grace window, ask the gateway
 * for the authoritative status and finalize (enroll) or fail accordingly.
 *
 * Runs on an interval started from app bootstrap. Stale PENDING purchases that
 * never resolve (abandoned checkouts) are expired after a max age so the table
 * doesn't grow unbounded.
 */
import { prisma } from "../../lib/prisma.js";
import { env } from "../../env.js";
import { getGateway } from "./gateway.registry.js";
import { processEvent } from "./payment.service.js";
import type { GatewayEvent } from "./gateway.types.js";

type Logger = { info: (o: unknown, m?: string) => void; error: (o: unknown, m?: string) => void };

export type ReconcileSummary = {
  scanned: number;
  completed: number;
  failed: number;
  stillPending: number;
  expired: number;
};

/** Reconcile a single purchase by polling its gateway. */
async function reconcileOne(purchaseId: string): Promise<"completed" | "failed" | "pending" | "skip"> {
  const purchase = await prisma.purchase.findUnique({
    where: { id: purchaseId },
    include: { student: { include: { user: true } } },
  });
  if (!purchase || purchase.status !== "PENDING") return "skip";

  const gateway = getGateway(purchase.paymentProvider);
  if (!gateway || !gateway.isConfigured()) return "skip";

  const status = await gateway.fetchStatus({
    id: purchase.id,
    transactionId: purchase.transactionId,
    amountCents: purchase.amountCents,
    studentEmail: purchase.student.user.email,
    studentPhone: purchase.student.user.phone,
  });
  if (!status) return "pending"; // couldn't determine; try again next sweep

  if (status.status === "pending") return "pending";

  // Build a normalised event the shared service can process. Reconcile polls
  // are trusted (server→gateway), so verification is not required here.
  const event: GatewayEvent = {
    purchaseId: purchase.id,
    transactionId: purchase.transactionId,
    status: status.status,
    paidCents: status.paidCents,
    paymentBrand: purchase.paymentProvider,
    raw: (status.raw as Record<string, unknown>) ?? {},
    verified: true,
  };

  const result = await processEvent(event, { source: "reconcile", requireVerified: false });
  if (!result.ok) return "pending";
  if (result.outcome === "completed" || result.outcome === "already_completed") return "completed";
  if (result.outcome === "failed") return "failed";
  return "pending";
}

/** One reconciliation pass over eligible stale PENDING purchases. */
export async function runReconciliationSweep(logger?: Logger): Promise<ReconcileSummary> {
  const graceMs = env.PAYMENT_RECONCILE_GRACE_SEC * 1000;
  const maxAgeMs = env.PAYMENT_PENDING_MAX_AGE_SEC * 1000;
  const now = Date.now();
  const olderThan = new Date(now - graceMs);
  const expireBefore = new Date(now - maxAgeMs);

  const pending = await prisma.purchase.findMany({
    where: { status: "PENDING", createdAt: { lt: olderThan } },
    select: { id: true, createdAt: true },
    orderBy: { createdAt: "asc" },
    take: env.PAYMENT_RECONCILE_BATCH,
  });

  const summary: ReconcileSummary = {
    scanned: pending.length,
    completed: 0,
    failed: 0,
    stillPending: 0,
    expired: 0,
  };

  for (const p of pending) {
    try {
      const outcome = await reconcileOne(p.id);
      if (outcome === "completed") summary.completed += 1;
      else if (outcome === "failed") summary.failed += 1;
      else {
        // Expire very old abandoned checkouts.
        if (p.createdAt < expireBefore) {
          await prisma.purchase.update({
            where: { id: p.id },
            data: { status: "FAILED", metadata: { expired: true, reason: "reconcile-timeout" } as never },
          });
          summary.expired += 1;
        } else {
          summary.stillPending += 1;
        }
      }
    } catch (err) {
      logger?.error({ err, purchaseId: p.id }, "reconcile purchase failed");
      summary.stillPending += 1;
    }
  }

  if (summary.scanned > 0) {
    logger?.info(summary, "payment reconciliation sweep");
  }
  return summary;
}

let timer: ReturnType<typeof setInterval> | null = null;

/** Start the periodic reconciliation sweep (called from app bootstrap). */
export function startReconciliationJob(logger?: Logger) {
  if (timer) return;
  const intervalMs = env.PAYMENT_RECONCILE_INTERVAL_SEC * 1000;
  if (intervalMs <= 0) return;
  timer = setInterval(() => {
    void runReconciliationSweep(logger);
  }, intervalMs);
  // Don't keep the process alive solely for this timer.
  if (typeof timer.unref === "function") timer.unref();
  logger?.info({ intervalSec: env.PAYMENT_RECONCILE_INTERVAL_SEC }, "payment reconciliation job started");
}

export function stopReconciliationJob() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
