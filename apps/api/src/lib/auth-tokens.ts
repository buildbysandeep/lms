/**
 * Single-use, hashed, expiring tokens for email verification + password reset.
 *
 * Security model:
 *  - A high-entropy raw token is generated and emailed to the user ONCE.
 *  - Only the SHA-256 hash is stored in the DB, so a DB leak can't be used to
 *    verify emails or reset passwords.
 *  - Tokens are single-use (markUsed) and expire.
 *  - Issuing a new token of a given purpose invalidates prior unused ones.
 */
import { randomBytes, createHash } from "node:crypto";
import type { TokenPurpose } from "@prisma/client";
import { prisma } from "./prisma.js";

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000; // 1h

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function ttlFor(purpose: TokenPurpose): number {
  return purpose === "PASSWORD_RESET" ? PASSWORD_RESET_TTL_MS : EMAIL_VERIFY_TTL_MS;
}

/** Create a token, returning the RAW value (to email). Invalidates prior ones. */
export async function issueToken(userId: string, purpose: TokenPurpose): Promise<string> {
  // Invalidate any outstanding unused tokens of the same purpose.
  await prisma.verificationToken.deleteMany({ where: { userId, purpose, usedAt: null } });

  const raw = randomBytes(32).toString("base64url");
  await prisma.verificationToken.create({
    data: {
      userId,
      tokenHash: hashToken(raw),
      purpose,
      expiresAt: new Date(Date.now() + ttlFor(purpose)),
    },
  });
  return raw;
}

export type ConsumeResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "expired" | "used" };

/** Validate + atomically consume a token. */
export async function consumeToken(raw: string, purpose: TokenPurpose): Promise<ConsumeResult> {
  if (!raw) return { ok: false, reason: "invalid" };
  const token = await prisma.verificationToken.findUnique({
    where: { tokenHash: hashToken(raw) },
  });
  if (!token || token.purpose !== purpose) return { ok: false, reason: "invalid" };
  if (token.usedAt) return { ok: false, reason: "used" };
  if (token.expiresAt < new Date()) return { ok: false, reason: "expired" };

  // Single-use: mark used (guard against races with a conditional update).
  const res = await prisma.verificationToken.updateMany({
    where: { id: token.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (res.count === 0) return { ok: false, reason: "used" };

  return { ok: true, userId: token.userId };
}

/** Best-effort cleanup of expired/used tokens (call from a sweep if desired). */
export async function purgeStaleTokens(): Promise<number> {
  const res = await prisma.verificationToken.deleteMany({
    where: { OR: [{ expiresAt: { lt: new Date() } }, { usedAt: { not: null } }] },
  });
  return res.count;
}
