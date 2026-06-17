import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { logAudit } from "../../../lib/audit.js";
import { prisma } from "../../../lib/prisma.js";
import {
  onUserRegistered,
  sendEmailVerification,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
} from "../../../lib/auth-flows.js";
import * as authService from "./auth.service.js";
import { requiresLoginOtp, sendLoginOtp, verifyLoginOtp } from "../../../lib/login-2fa.js";
import { unauthorized } from "../../../lib/errors.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const login2faSchema = z.object({
  tempToken: z.string().min(1),
  code: z.string().min(6).max(10),
});

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

export async function login(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const body = loginSchema.parse(request.body);
  const user = await authService.validateStudentCredentials(body);

  if (requiresLoginOtp(user)) {
    await sendLoginOtp(user);
    const tempToken = app.jwt.sign(
      { sub: user.id, kind: user.kind, roleSlug: null, pending2fa: true },
      { expiresIn: "10m" },
    );
    return reply.send({ twoFactorRequired: true, tempToken });
  }

  const token = app.jwt.sign({
    sub: user.id,
    kind: user.kind,
    roleSlug: null,
  });
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });
  await logAudit({
    request,
    action: "student.auth.login",
    actorId: user.id,
    actorLabel: user.name,
    targetType: "User",
    targetId: user.id,
    targetName: user.email,
  });
  reply.send({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      kind: user.kind,
    },
  });
}

export async function login2fa(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const body = login2faSchema.parse(request.body);
  let decoded: { sub: string; pending2fa?: boolean; kind: string };
  try {
    decoded = (await app.jwt.verify(body.tempToken)) as typeof decoded;
  } catch {
    throw unauthorized("Invalid or expired login session");
  }
  if (!decoded.pending2fa) throw unauthorized("Invalid login session");

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    include: { studentProfile: true },
  });
  if (!user || user.kind !== "STUDENT" || !user.studentProfile) throw unauthorized();

  const ok = await verifyLoginOtp(user, body.code);
  if (!ok) throw unauthorized("Invalid or expired code");

  const token = app.jwt.sign({ sub: user.id, kind: user.kind, roleSlug: null });
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });
  await logAudit({
    request,
    action: "student.auth.login.2fa",
    actorId: user.id,
    actorLabel: user.name,
    targetType: "User",
    targetId: user.id,
    targetName: user.email,
  });
  reply.send({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      kind: user.kind,
    },
  });
}

export async function signup(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const body = signupSchema.parse(request.body);
  const user = await authService.signupStudent(body);
  const token = app.jwt.sign({
    sub: user.id,
    kind: user.kind,
    roleSlug: null,
  });
  await logAudit({
    request,
    action: "student.auth.signup",
    actorId: user.id,
    actorLabel: user.name,
    targetType: "User",
    targetId: user.id,
    targetName: user.email,
  });
  // Fire welcome + email-verification (best-effort; never blocks signup).
  void onUserRegistered(user.id);
  reply.send({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      kind: user.kind,
      emailVerified: false,
    },
  });
}

const verifyEmailSchema = z.object({ token: z.string().min(1) });
const forgotSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({ token: z.string().min(1), password: z.string().min(8).max(200) });

export async function verifyEmailHandler(request: FastifyRequest) {
  const { token } = verifyEmailSchema.parse(request.body);
  const res = await verifyEmail(token);
  if (!res.ok) {
    return { ok: false as const, reason: res.reason };
  }
  return { ok: true as const };
}

export async function resendVerification(request: FastifyRequest) {
  const userId = request.currentUser!.id;
  const res = await sendEmailVerification(userId);
  return { ok: true as const, sent: res.sent };
}

export async function forgotPassword(request: FastifyRequest) {
  const { email } = forgotSchema.parse(request.body);
  await requestPasswordReset(email, "STUDENT");
  // Always the same response (no account enumeration).
  return { ok: true as const };
}

export async function resetPasswordHandler(request: FastifyRequest) {
  const { token, password } = resetSchema.parse(request.body);
  const res = await resetPassword(token, password);
  if (!res.ok) return { ok: false as const, reason: res.reason };
  await logAudit({ request, action: "student.auth.password_reset" });
  return { ok: true as const };
}

export async function me(request: FastifyRequest) {
  const userId = request.currentUser!.id;
  const session = await authService.getStudentSession(userId);
  return { user: session };
}

export async function logout(request: FastifyRequest) {
  await logAudit({
    request,
    action: "student.auth.logout",
    actorId: request.currentUser!.id,
    actorLabel: "student",
  });
  return { ok: true };
}

export async function changePassword(request: FastifyRequest) {
  const body = changePasswordSchema.parse(request.body);
  await authService.changePassword(request.currentUser!.id, body.currentPassword, body.newPassword);
  await logAudit({
    request,
    action: "student.auth.password_changed",
    actorId: request.currentUser!.id,
  });
  return { ok: true };
}
