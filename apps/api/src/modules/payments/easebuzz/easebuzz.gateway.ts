/**
 * Easebuzz implementation of the PaymentGateway interface.
 *
 * Keeps ALL Easebuzz-specific logic (hashing, field mapping, UDF usage,
 * endpoints, status normalisation) in one place so the rest of the platform
 * stays provider-agnostic.
 */
import { prisma } from "../../../lib/prisma.js";
import { env } from "../../../env.js";
import { notFound, badRequest } from "../../../lib/errors.js";
import {
  easebuzzBaseUrl,
  easebuzzInitiateLink,
  easebuzzVerifyResponseHash,
  easebuzzTransactionStatus,
  formatEasebuzzAmount,
  formatEasebuzzPhone,
} from "../../../lib/easebuzz.js";
import type {
  CheckoutSession,
  GatewayEvent,
  NormalizedStatus,
  PaymentGateway,
} from "../gateway.types.js";

function firstName(full: string): string {
  const t = full.trim();
  if (!t) return "Learner";
  return t.split(/\s+/)[0]!.slice(0, 40);
}

function parseAmountToCents(amountStr: string | undefined): number {
  if (!amountStr) return -1;
  const n = Number.parseFloat(amountStr);
  if (Number.isNaN(n)) return -1;
  return Math.round(n * 100);
}

/** Map Easebuzz status strings onto our normalised set. */
function normalizeStatus(raw: string | undefined): NormalizedStatus {
  const s = (raw ?? "").toLowerCase();
  if (s === "success") return "success";
  if (s === "pending" || s === "initiated") return "pending";
  return "failed"; // failure, usercancelled, bounced, etc.
}

export class EasebuzzGateway implements PaymentGateway {
  readonly id = "easebuzz";

  isConfigured(): boolean {
    return Boolean(env.EASEBUZZ_MERCHANT_KEY && env.EASEBUZZ_SALT);
  }

  async startCheckout(input: { studentId: string; courseId: string }): Promise<CheckoutSession> {
    const key = env.EASEBUZZ_MERCHANT_KEY;
    const salt = env.EASEBUZZ_SALT;
    if (!key || !salt) throw badRequest("Payment gateway is not configured");

    const { studentId, courseId } = input;

    const [course, student] = await Promise.all([
      prisma.course.findUnique({
        where: { id: courseId },
        include: { instructor: { include: { user: true } } },
      }),
      prisma.studentProfile.findUnique({ where: { id: studentId }, include: { user: true } }),
    ]);

    if (!course || course.status !== "PUBLISHED") throw notFound("Course not available");
    if (!student) throw notFound("Student not found");
    if (course.priceCents <= 0) throw badRequest("This course does not require payment");

    const existing = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId, courseId } },
    });
    if (existing) throw badRequest("Already enrolled");

    const txnid = `EBZ${Date.now().toString(36)}${Math.random()
      .toString(36)
      .slice(2, 10)}`.toUpperCase();

    // Reuse an existing PENDING purchase (idempotent re-attempts) or create one.
    let purchaseRow = await prisma.purchase.findFirst({
      where: { studentId, courseId, status: "PENDING", paymentProvider: this.id },
      orderBy: { createdAt: "desc" },
    });

    if (!purchaseRow) {
      purchaseRow = await prisma.purchase.create({
        data: {
          studentId,
          courseId,
          productName: course.title,
          transactionId: txnid,
          amountCents: course.priceCents,
          status: "PENDING",
          paymentProvider: this.id,
        },
      });
    } else {
      await prisma.purchase.update({ where: { id: purchaseRow.id }, data: { transactionId: txnid } });
    }

    const base = easebuzzBaseUrl(env.EASEBUZZ_ENV);
    const surl = `${env.API_PUBLIC_URL.replace(/\/$/, "")}/api/payments/easebuzz/callback`;
    const furl = surl;

    const fields: Record<string, string> = {
      key,
      txnid,
      amount: formatEasebuzzAmount(course.priceCents),
      productinfo: course.title.slice(0, 100),
      firstname: firstName(student.user.name),
      email: student.user.email.toLowerCase(),
      phone: formatEasebuzzPhone(student.user.phone),
      surl,
      furl,
      udf1: studentId,
      udf2: courseId,
      udf3: purchaseRow.id, // our Purchase id — recovered in parseEvent
      udf4: "",
      udf5: "",
      udf6: "",
      udf7: "",
      udf8: "",
      udf9: "",
      udf10: "",
      address1: "NA",
      address2: "NA",
      city: "NA",
      state: "NA",
      country: "NA",
      zipcode: "000000",
    };

    const initiated = await easebuzzInitiateLink(base, fields, salt);
    if (!initiated.ok) {
      await prisma.purchase.update({
        where: { id: purchaseRow.id },
        data: { status: "FAILED", metadata: { error: initiated.message, raw: initiated.raw } as never },
      });
      throw badRequest(initiated.message);
    }

    return { paymentUrl: initiated.payUrl, transactionId: txnid, purchaseId: purchaseRow.id };
  }

  parseEvent(body: Record<string, string>, _opts: { isWebhook: boolean }): GatewayEvent | null {
    const salt = env.EASEBUZZ_SALT;
    if (!salt) return null;

    const verified = easebuzzVerifyResponseHash(body, salt);
    return {
      purchaseId: body.udf3 || undefined,
      transactionId: body.txnid || undefined,
      status: normalizeStatus(body.status),
      paidCents: parseAmountToCents(body.amount),
      paymentBrand: body.mode ?? body.bankcode ?? this.id,
      paymentLast4: body.cardnum?.slice(-4) ?? body.maskedcardno?.slice(-4) ?? null,
      receiptUrl: body.receipt ?? null,
      raw: body,
      verified,
    };
  }

  async fetchStatus(purchase: {
    id: string;
    transactionId: string;
    amountCents: number;
    studentEmail: string;
    studentPhone: string | null;
  }): Promise<{ status: NormalizedStatus; paidCents: number; raw: unknown } | null> {
    const key = env.EASEBUZZ_MERCHANT_KEY;
    const salt = env.EASEBUZZ_SALT;
    if (!key || !salt) return null;

    const base = easebuzzBaseUrl(env.EASEBUZZ_ENV);
    const result = await easebuzzTransactionStatus(
      base,
      {
        key,
        txnid: purchase.transactionId,
        amount: formatEasebuzzAmount(purchase.amountCents),
        email: purchase.studentEmail.toLowerCase(),
        phone: formatEasebuzzPhone(purchase.studentPhone),
      },
      salt,
    );
    if (!result.ok) return null;
    return {
      status: normalizeStatus(result.status),
      paidCents: parseAmountToCents(result.amount),
      raw: result.raw,
    };
  }
}
