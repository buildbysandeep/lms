/**
 * Shared email-verification + password-reset flows, reusable across all user
 * kinds (student, teacher, admin). Keeps the token + email orchestration in one
 * place so each panel's auth module just calls these.
 *
 * Privacy: forgot-password never reveals whether an email exists.
 */
import bcrypt from "bcryptjs";
import { prisma } from "./prisma.js";
import { env } from "../env.js";
import { issueToken, consumeToken } from "./auth-tokens.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendTeacherWelcomeEmail,
  emailConfigured,
} from "./email.js";
import { badRequest } from "./errors.js";

/** Build a panel URL for the user's kind (student/teacher/admin web origins). */
function webOriginFor(kind: "STUDENT" | "TEACHER" | "ADMIN"): string {
  if (kind === "TEACHER") return env.TEACHER_WEB_ORIGIN.replace(/\/$/, "");
  if (kind === "ADMIN") return env.WEB_ORIGIN.replace(/\/$/, "");
  return env.STUDENT_WEB_ORIGIN.replace(/\/$/, "");
}

/**
 * Send (or resend) the email-verification link for a user. Safe to call right
 * after signup. No-ops silently if already verified.
 */
export async function sendEmailVerification(userId: string): Promise<{ sent: boolean }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.emailVerifiedAt) return { sent: false };

  const raw = await issueToken(user.id, "EMAIL_VERIFICATION");
  const verifyUrl = `${webOriginFor(user.kind)}/verify-email?token=${encodeURIComponent(raw)}`;
  const res = await sendVerificationEmail({ to: user.email, name: user.name, verifyUrl });
  return { sent: res.sent };
}

/** Fire-and-forget welcome + verification email on registration. */
export async function onUserRegistered(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  if (user.kind === "TEACHER") {
    await sendTeacherWelcomeEmail({ to: user.email, name: user.name }).catch(() => {});
  } else {
    await sendWelcomeEmail({ to: user.email, name: user.name }).catch(() => {});
  }
  await sendEmailVerification(userId).catch(() => {});
}

export type VerifyEmailResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "expired" | "used" };

export async function verifyEmail(rawToken: string): Promise<VerifyEmailResult> {
  const result = await consumeToken(rawToken, "EMAIL_VERIFICATION");
  if (!result.ok) return { ok: false, reason: result.reason };
  await prisma.user.update({
    where: { id: result.userId },
    data: { emailVerifiedAt: new Date() },
  });
  return { ok: true };
}

/**
 * Begin a password reset. Always resolves the same way regardless of whether
 * the email exists (prevents account enumeration). When email is unconfigured in
 * development, the reset URL is logged so flows can still be tested.
 */
export async function requestPasswordReset(
  email: string,
  kind?: "STUDENT" | "TEACHER" | "ADMIN",
): Promise<void> {
  const normalized = email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email: normalized } });
  // If a kind is provided, only proceed for matching accounts (per-panel reset).
  if (!user || (kind && user.kind !== kind) || !user.passwordHash) return;

  const raw = await issueToken(user.id, "PASSWORD_RESET");
  const resetUrl = `${webOriginFor(user.kind)}/reset-password?token=${encodeURIComponent(raw)}`;
  if (!emailConfigured() && env.NODE_ENV !== "production") {
    console.info("[password-reset link]", user.email, resetUrl);
  }
  await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl }).catch(() => {});
}

export type ResetPasswordResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "expired" | "used" };

export async function resetPassword(
  rawToken: string,
  newPassword: string,
): Promise<ResetPasswordResult> {
  if (newPassword.length < 8) throw badRequest("Password must be at least 8 characters");
  const result = await consumeToken(rawToken, "PASSWORD_RESET");
  if (!result.ok) return { ok: false, reason: result.reason };

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: result.userId },
    data: { passwordHash },
  });
  // Invalidate any other outstanding reset tokens for safety.
  await prisma.verificationToken
    .deleteMany({ where: { userId: result.userId, purpose: "PASSWORD_RESET", usedAt: null } })
    .catch(() => {});
  return { ok: true };
}
