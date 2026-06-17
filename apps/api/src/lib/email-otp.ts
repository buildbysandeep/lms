import { createHash, randomInt } from "node:crypto";
import type { OtpPurpose } from "@prisma/client";
import { prisma } from "./prisma.js";
import { env } from "../env.js";

const OTP_TTL_MS = 10 * 60 * 1000;

function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

function generateCode(): string {
  return String(randomInt(100_000, 1_000_000));
}

export async function issueEmailOtp(params: {
  email: string;
  purpose: OtpPurpose;
  userId?: string;
}): Promise<string> {
  const email = params.email.toLowerCase().trim();
  const code = generateCode();

  await prisma.emailOtp.deleteMany({
    where: { email, purpose: params.purpose, usedAt: null },
  });

  await prisma.emailOtp.create({
    data: {
      email,
      userId: params.userId ?? null,
      purpose: params.purpose,
      codeHash: hashCode(code),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
  });

  if (!env.RESEND_API_KEY && env.NODE_ENV !== "production") {
    console.info(`[otp:${params.purpose}]`, email, code);
  }

  return code;
}

export async function verifyEmailOtp(params: {
  email: string;
  purpose: OtpPurpose;
  code: string;
  userId?: string;
}): Promise<boolean> {
  const email = params.email.toLowerCase().trim();
  const normalized = params.code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(normalized)) return false;

  const row = await prisma.emailOtp.findFirst({
    where: {
      email,
      purpose: params.purpose,
      usedAt: null,
      ...(params.userId ? { userId: params.userId } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  if (!row || row.expiresAt < new Date() || row.codeHash !== hashCode(normalized)) {
    return false;
  }

  const res = await prisma.emailOtp.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  return res.count > 0;
}
