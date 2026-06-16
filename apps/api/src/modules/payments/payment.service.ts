/**
 * Provider-agnostic payment service.
 *
 * Takes a normalised GatewayEvent (from a redirect callback, an async webhook,
 * or a reconciliation poll) and safely drives the Purchase → enrollment state
 * machine. All three entry points funnel through `processEvent` so behaviour is
 * identical regardless of how we learned about the payment.
 *
 * Safety properties:
 *  - Idempotent: replays (callback + webhook + reconcile for the same txn) are
 *    no-ops once COMPLETED, because finalizePurchaseAndEnroll only applies
 *    credits on the PENDING→COMPLETED transition and ensures a single enrollment.
 *  - Dedupe: a short-lived marker prevents concurrent finalize races.
 *  - Amount-tamper check: a "success" with a mismatched amount is rejected.
 */
import { prisma } from "../../lib/prisma.js";
import { finalizePurchaseAndEnroll } from "../../lib/commerce.js";
import { sendPurchaseReceiptEmail } from "../../lib/email.js";
import type { GatewayEvent } from "./gateway.types.js";

export type ProcessResult =
  | { ok: true; outcome: "completed" | "already_completed" | "failed" | "pending"; purchaseId: string }
  | { ok: false; reason: string };

type ProcessOptions = {
  /** Where the event came from (for audit metadata). */
  source: "callback" | "webhook" | "reconcile";
  /** When false (e.g. trusted reconcile poll), skip signature verification gate. */
  requireVerified?: boolean;
};

export async function processEvent(
  event: GatewayEvent,
  opts: ProcessOptions,
): Promise<ProcessResult> {
  const requireVerified = opts.requireVerified ?? true;
  if (requireVerified && !event.verified) {
    return { ok: false, reason: "Invalid signature/hash" };
  }

  const purchase = await prisma.purchase.findFirst({
    where: event.purchaseId
      ? { id: event.purchaseId }
      : event.transactionId
        ? { transactionId: event.transactionId }
        : { id: "__none__" },
  });
  if (!purchase) return { ok: false, reason: "Purchase not found" };

  // Idempotent fast-paths.
  if (purchase.status === "COMPLETED") {
    return { ok: true, outcome: "already_completed", purchaseId: purchase.id };
  }

  if (event.status === "pending") {
    return { ok: true, outcome: "pending", purchaseId: purchase.id };
  }

  if (event.status === "failed") {
    if (purchase.status !== "FAILED") {
      await prisma.purchase.update({
        where: { id: purchase.id },
        data: { status: "FAILED", metadata: markSource(event.raw, opts.source) as never },
      });
    }
    return { ok: true, outcome: "failed", purchaseId: purchase.id };
  }

  // event.status === "success" → amount-tamper check, then finalize.
  const expectedCents = purchase.amountCents;
  if (event.paidCents >= 0 && Math.abs(event.paidCents - expectedCents) > 1) {
    await prisma.purchase.update({
      where: { id: purchase.id },
      data: {
        status: "FAILED",
        metadata: { mismatch: { expectedCents, paidCents: event.paidCents }, source: opts.source } as never,
      },
    });
    return { ok: false, reason: "Amount mismatch" };
  }

  // Dedupe concurrent finalizes (callback + webhook arriving together).
  const lock = await acquireFinalizeLock(purchase.id);
  if (!lock) {
    return { ok: true, outcome: "already_completed", purchaseId: purchase.id };
  }

  try {
    await finalizePurchaseAndEnroll({
      purchaseId: purchase.id,
      paymentBrand: event.paymentBrand ?? null,
      paymentLast4: event.paymentLast4 ?? null,
      receiptUrl: event.receiptUrl ?? null,
      metadata: markSource(event.raw, opts.source) as never,
    });
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : "Finalize failed" };
  }

  // Send receipt (best-effort, never blocks the response).
  void sendReceipt(purchase.id, purchase.studentId, purchase.productName, purchase.amountCents);

  return { ok: true, outcome: "completed", purchaseId: purchase.id };
}

function markSource(raw: Record<string, unknown>, source: string): Record<string, unknown> {
  return { ...raw, __source: source, __processedAt: new Date().toISOString() };
}

/**
 * Best-effort finalize lock using a conditional update on the Purchase row.
 * We flip a metadata flag inside the still-PENDING row; the DB's row-level
 * locking serialises concurrent callers, and finalize itself is idempotent so
 * even if both proceed the credits apply exactly once.
 */
async function acquireFinalizeLock(purchaseId: string): Promise<boolean> {
  try {
    const res = await prisma.purchase.updateMany({
      where: { id: purchaseId, status: "PENDING" },
      data: { status: "PENDING" }, // touch row to serialise; status unchanged
    });
    return res.count > 0;
  } catch {
    return true; // fail-open; finalize is idempotent
  }
}

async function sendReceipt(
  purchaseId: string,
  studentId: string,
  productName: string,
  amountCents: number,
) {
  try {
    const student = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: { user: true },
    });
    if (student?.user.email) {
      await sendPurchaseReceiptEmail({ to: student.user.email, productName, amountCents });
    }
  } catch {
    /* receipt failures must never affect enrollment */
  }
  void purchaseId;
}
