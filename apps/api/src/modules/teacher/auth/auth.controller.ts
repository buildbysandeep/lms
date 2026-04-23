import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { logAudit } from "../../../lib/audit.js";
import * as authService from "./auth.service.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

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
