import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { logAudit } from "../../../lib/audit.js";
import { prisma } from "../../../lib/prisma.js";
import { badRequest, conflict, unauthorized } from "../../../lib/errors.js";
import {
  onUserRegistered,
  sendEmailVerification,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
} from "../../../lib/auth-flows.js";
import { issueEmailOtp, verifyEmailOtp } from "../../../lib/email-otp.js";
import { sendTeacherApplyCodeEmail } from "../../../lib/email-templates/index.js";
import { requiresLoginOtp, sendLoginOtp, verifyLoginOtp } from "../../../lib/login-2fa.js";
import * as authService from "./auth.service.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const login2faSchema = z.object({
  tempToken: z.string().min(1),
  code: z.string().min(6).max(10),
});

const applySchema = z.object({
  name: z.string().min(2).max(150),
  email: z.string().email(),
  password: z.string().min(8).max(200),
  headline: z.string().max(200).optional(),
  expertise: z.string().max(200).optional(),
  bio: z.string().max(2000).optional(),
  applyToken: z.string().min(1),
});

function teacherUserPayload(user: NonNullable<Awaited<ReturnType<typeof authService.validateTeacherCredentials>>>) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    kind: user.kind,
    teacherProfile: user.teacherProfile
      ? {
          id: user.teacherProfile.id,
          headline: user.teacherProfile.headline,
          verificationStatus: user.teacherProfile.verificationStatus,
          sharePercent: user.teacherProfile.sharePercent,
          rating: user.teacherProfile.rating,
          contributorTier: user.teacherProfile.contributorTier,
        }
      : null,
  };
}

export async function applySendCode(request: FastifyRequest) {
  const { email } = z.object({ email: z.string().email() }).parse(request.body);
  const normalized = email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email: normalized } });
  if (existing) throw conflict("An account with this email already exists");

  const code = await issueEmailOtp({ email: normalized, purpose: "TEACHER_APPLY" });
  await sendTeacherApplyCodeEmail({ to: normalized, code }).catch(() => {});
  return { ok: true };
}

export async function applyVerifyCode(app: FastifyInstance, request: FastifyRequest) {
  const body = z
    .object({ email: z.string().email(), code: z.string().min(6).max(10) })
    .parse(request.body);
  const email = body.email.toLowerCase().trim();
  const ok = await verifyEmailOtp({ email, purpose: "TEACHER_APPLY", code: body.code });
  if (!ok) throw badRequest("Invalid or expired verification code");

  const applyToken = app.jwt.sign(
    { email, purpose: "teacher_apply" as const },
    { expiresIn: "15m" },
  );
  return { ok: true, applyToken };
}

export async function apply(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const body = applySchema.parse(request.body);
  const email = body.email.toLowerCase().trim();

  let decoded: { email?: string; purpose?: string };
  try {
    decoded = (await app.jwt.verify(body.applyToken)) as typeof decoded;
  } catch {
    throw badRequest("Email verification expired. Please verify your email again.");
  }
  if (decoded.purpose !== "teacher_apply" || decoded.email !== email) {
    throw badRequest("Invalid apply session. Verify your email first.");
  }

  const user = await authService.applyAsTeacher({ ...body, email });

  const token = app.jwt.sign({
    sub: user.id,
    kind: user.kind,
    roleSlug: user.role?.slug ?? null,
  });

  await logAudit({
    request,
    action: "teacher.auth.applied",
    actorId: user.id,
    actorLabel: user.name,
    targetType: "TeacherProfile",
    targetId: user.teacherProfile?.id ?? user.id,
    targetName: user.email,
  });

  void onUserRegistered(user.id);

  reply.code(201).send({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      kind: user.kind,
      teacherProfile: user.teacherProfile
        ? {
            id: user.teacherProfile.id,
            headline: user.teacherProfile.headline,
            verificationStatus: user.teacherProfile.verificationStatus,
            sharePercent: user.teacherProfile.sharePercent,
            rating: user.teacherProfile.rating,
            contributorTier: user.teacherProfile.contributorTier,
          }
        : null,
    },
  });
}

export async function login(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const body = loginSchema.parse(request.body);
  const user = await authService.validateTeacherCredentials(body);

  if (requiresLoginOtp(user)) {
    await sendLoginOtp(user);
    const tempToken = app.jwt.sign(
      {
        sub: user.id,
        kind: user.kind,
        roleSlug: user.role?.slug ?? null,
        pending2fa: true,
      },
      { expiresIn: "10m" },
    );
    return reply.send({ twoFactorRequired: true, tempToken });
  }

  const token = app.jwt.sign({
    sub: user.id,
    kind: user.kind,
    roleSlug: user.role?.slug ?? null,
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await logAudit({
    request,
    action: "teacher.auth.login",
    actorId: user.id,
    actorLabel: user.name,
    targetType: "User",
    targetId: user.id,
    targetName: user.email,
  });

  reply.send({ token, user: teacherUserPayload(user) });
}

export async function login2fa(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const body = login2faSchema.parse(request.body);
  let decoded: { sub: string; pending2fa?: boolean; kind: string; roleSlug?: string | null };
  try {
    decoded = (await app.jwt.verify(body.tempToken)) as typeof decoded;
  } catch {
    throw unauthorized("Invalid or expired login session");
  }
  if (!decoded.pending2fa) throw unauthorized("Invalid login session");

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    include: { teacherProfile: true, role: true },
  });
  if (!user || user.kind !== "TEACHER" || !user.teacherProfile) throw unauthorized();

  const ok = await verifyLoginOtp(user, body.code);
  if (!ok) throw unauthorized("Invalid or expired code");

  const token = app.jwt.sign({
    sub: user.id,
    kind: user.kind,
    roleSlug: user.role?.slug ?? null,
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await logAudit({
    request,
    action: "teacher.auth.login.2fa",
    actorId: user.id,
    actorLabel: user.name,
    targetType: "User",
    targetId: user.id,
    targetName: user.email,
  });

  reply.send({ token, user: teacherUserPayload(user) });
}

export async function me(request: FastifyRequest) {
  const userId = request.currentUser!.id;
  const session = await authService.getTeacherSession(userId);
  return { user: session };
}

export async function logout(request: FastifyRequest) {
  await logAudit({
    request,
    action: "teacher.auth.logout",
    actorId: request.currentUser!.id,
    actorLabel: "teacher",
  });
  return { ok: true };
}

const verifyEmailSchema = z.object({ token: z.string().min(1) });
const forgotSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({ token: z.string().min(1), password: z.string().min(8).max(200) });

export async function verifyEmailHandler(request: FastifyRequest) {
  const { token } = verifyEmailSchema.parse(request.body);
  const res = await verifyEmail(token);
  return res.ok ? { ok: true as const } : { ok: false as const, reason: res.reason };
}

export async function resendVerification(request: FastifyRequest) {
  const res = await sendEmailVerification(request.currentUser!.id);
  return { ok: true as const, sent: res.sent };
}

export async function forgotPassword(request: FastifyRequest) {
  const { email } = forgotSchema.parse(request.body);
  await requestPasswordReset(email, "TEACHER");
  return { ok: true as const };
}

export async function resetPasswordHandler(request: FastifyRequest) {
  const { token, password } = resetSchema.parse(request.body);
  const res = await resetPassword(token, password);
  if (!res.ok) return { ok: false as const, reason: res.reason };
  await logAudit({ request, action: "teacher.auth.password_reset" });
  return { ok: true as const };
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(200),
});

export async function changePassword(request: FastifyRequest) {
  const body = changePasswordSchema.parse(request.body);
  await authService.changePassword(
    request.currentUser!.id,
    body.currentPassword,
    body.newPassword,
  );
  await logAudit({
    request,
    action: "teacher.auth.password_changed",
    actorId: request.currentUser!.id,
    actorLabel: "teacher",
  });
  return { ok: true as const };
}
