import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { logAudit } from "../../../lib/audit.js";
import * as authService from "./auth.service.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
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
  const token = app.jwt.sign({
    sub: user.id,
    kind: user.kind,
    roleSlug: null,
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
