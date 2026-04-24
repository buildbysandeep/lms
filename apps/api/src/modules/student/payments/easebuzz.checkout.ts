import { prisma } from "../../../lib/prisma.js";
import { env } from "../../../env.js";
import { notFound, badRequest } from "../../../lib/errors.js";
import {
  easebuzzBaseUrl,
  easebuzzInitiateLink,
  easebuzzVerifyResponseHash,
  formatEasebuzzAmount,
  formatEasebuzzPhone,
} from "../../../lib/easebuzz.js";
import { finalizePurchaseAndEnroll } from "../../../lib/commerce.js";
import { sendPurchaseReceiptEmail } from "../../../lib/email.js";

function firstName(full: string): string {
  const t = full.trim();
  if (!t) return "Learner";
  return t.split(/\s+/)[0]!.slice(0, 40);
}

export async function startEasebuzzCheckout(studentId: string, courseId: string) {
  const key = env.EASEBUZZ_MERCHANT_KEY;
  const salt = env.EASEBUZZ_SALT;
  if (!key || !salt) {
    throw badRequest("Payment gateway is not configured");
  }

  const [course, student] = await Promise.all([
    prisma.course.findUnique({
      where: { id: courseId },
      include: { instructor: { include: { user: true } } },
    }),
    prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: { user: true },
    }),
  ]);

  if (!course || course.status !== "PUBLISHED") throw notFound("Course not available");
  if (!student) throw notFound("Student not found");
  if (course.priceCents <= 0) {
    throw badRequest("This course does not require payment");
  }

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) throw badRequest("Already enrolled");

  const txnid = `EBZ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.toUpperCase();

  let purchaseRow = await prisma.purchase.findFirst({
    where: {
      studentId,
      courseId,
      status: "PENDING",
      paymentProvider: "easebuzz",
    },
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
        paymentProvider: "easebuzz",
      },
    });
  } else {
    await prisma.purchase.update({
      where: { id: purchaseRow.id },
      data: { transactionId: txnid },
    });
  }

  const base = easebuzzBaseUrl(env.EASEBUZZ_ENV);
  const surl = `${env.API_PUBLIC_URL.replace(/\/$/, "")}/api/payments/easebuzz/callback`;
  const furl = surl;

  const amountStr = formatEasebuzzAmount(course.priceCents);
  const fields: Record<string, string> = {
    key,
    txnid,
    amount: amountStr,
    productinfo: course.title.slice(0, 100),
    firstname: firstName(student.user.name),
    email: student.user.email.toLowerCase(),
    phone: formatEasebuzzPhone(student.user.phone),
    surl,
    furl,
    udf1: studentId,
    udf2: courseId,
    udf3: purchaseRow.id,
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

function parseAmountToCents(amountStr: string): number {
  const n = Number.parseFloat(amountStr);
  if (Number.isNaN(n)) return -1;
  return Math.round(n * 100);
}

export async function handleEasebuzzCallback(body: Record<string, string>) {
  const salt = env.EASEBUZZ_SALT;
  if (!salt) return { ok: false as const, message: "Gateway not configured" };

  if (!easebuzzVerifyResponseHash(body, salt)) {
    return { ok: false as const, message: "Invalid payment hash" };
  }

  const purchaseId = body.udf3;
  const txnid = body.txnid;
  const status = body.status?.toLowerCase();

  const purchase = await prisma.purchase.findFirst({
    where: purchaseId ? { id: purchaseId } : { transactionId: txnid },
  });
  if (!purchase) {
    return { ok: false as const, message: "Purchase not found" };
  }

  const expectedCents = purchase.amountCents;
  const paidCents = parseAmountToCents(body.amount ?? "0");
  if (status === "success" && paidCents >= 0 && Math.abs(paidCents - expectedCents) > 1) {
    await prisma.purchase.update({
      where: { id: purchase.id },
      data: {
        status: "FAILED",
        metadata: { mismatch: { expectedCents, paidCents, body } } as never,
      },
    });
    return { ok: false as const, message: "Amount mismatch" };
  }

  if (status === "success") {
    await finalizePurchaseAndEnroll({
      purchaseId: purchase.id,
      paymentBrand: body.mode ?? body.bankcode ?? "easebuzz",
      paymentLast4: body.cardnum?.slice(-4) ?? body.maskedcardno?.slice(-4) ?? null,
      receiptUrl: body.receipt ?? null,
      metadata: body as unknown as Record<string, string>,
    });
    const student = await prisma.studentProfile.findUnique({
      where: { id: purchase.studentId },
      include: { user: true },
    });
    if (student?.user.email) {
      await sendPurchaseReceiptEmail({
        to: student.user.email,
        productName: purchase.productName,
        amountCents: purchase.amountCents,
      });
    }
    return { ok: true as const, purchaseId: purchase.id };
  }

  await prisma.purchase.update({
    where: { id: purchase.id },
    data: { status: "FAILED", metadata: body as never },
  });
  return { ok: true as const, failed: true as const, purchaseId: purchase.id };
}
