import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { logAudit } from "../../../lib/audit.js";
import {
  onUserRegistered,
  sendEmailVerification,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
} from "../../../lib/auth-flows.js";
import * as authService from "./auth.service.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const applySchema = z.object({
  name: z.string().min(2).max(150),
  email: z.string().email(),
  password: z.string().min(8).max(200),
  headline: z.string().max(200).optional(),
  expertise: z.string().max(200).optional(),
  bio: z.string().max(2000).optional(),
});

export async function apply(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const body = applySchema.parse(request.body);
  const user = await authService.applyAsTeacher(body);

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

  // Best-effort welcome + email-verification.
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

  const token = app.jwt.sign({
    sub: user.id,
    kind: user.kind,
    roleSlug: user.role?.slug ?? null,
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

  reply.send({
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
