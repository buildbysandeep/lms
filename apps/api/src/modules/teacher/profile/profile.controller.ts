import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./profile.service.js";
import { logAudit } from "../../../lib/audit.js";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().max(30).nullable().optional(),
  location: z.string().max(120).nullable().optional(),
  headline: z.string().max(200).optional(),
  bio: z.string().max(1500).optional(),
  avatarUrl: z.string().url().nullable().optional(),
  expertise: z.string().max(200).optional(),
  linkedInUrl: z.string().url().nullable().optional(),
  websiteUrl: z.string().url().nullable().optional(),
  youtubeUrl: z.string().url().nullable().optional(),
  twitterHandle: z.string().max(50).nullable().optional(),
  introVideoUrl: z.string().url().nullable().optional(),
  introVideoAssetId: z.string().nullable().optional(),
});

export async function getProfile(request: FastifyRequest) {
  return service.getProfile(request.currentUser!.id);
}

export async function updateProfile(request: FastifyRequest) {
  const data = updateSchema.parse(request.body);
  const updated = await service.updateProfile(request.currentUser!.id, data);
  await logAudit({
    request,
    action: "teacher.profile.updated",
    actorId: request.currentUser!.id,
    actorLabel: "teacher",
    targetType: "TeacherProfile",
    targetId: updated.teacherProfile.id,
  });
  return updated;
}

export async function getIntroVideoPreview(request: FastifyRequest) {
  return service.getIntroVideoPreview(request.currentUser!.id);
}

export async function attachIntroVideo(request: FastifyRequest) {
  const body = z.object({ assetId: z.string() }).parse(request.body);
  return service.attachIntroVideo(request.currentUser!.id, body.assetId);
}

export async function updateSecurity(request: FastifyRequest) {
  const body = z.object({ twoFactorEnabled: z.boolean() }).parse(request.body);
  return service.updateSecurity(request.currentUser!.id, body.twoFactorEnabled);
}

const notifSchema = z.object({
  emailQna: z.boolean().optional(),
  emailEnrollments: z.boolean().optional(),
  emailReviews: z.boolean().optional(),
  emailPayouts: z.boolean().optional(),
  emailMarketing: z.boolean().optional(),
});

export async function getNotificationPrefs(request: FastifyRequest) {
  return service.getNotificationPrefs(request.currentUser!.id);
}

export async function updateNotificationPrefs(request: FastifyRequest) {
  const data = notifSchema.parse(request.body);
  return service.updateNotificationPrefs(request.currentUser!.id, data);
}
