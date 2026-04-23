import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./settings.service.js";

const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().nullish(),
  location: z.string().nullish(),
  bio: z.string().nullish(),
  avatarUrl: z.string().nullish(),
  headline: z.string().nullish(),
  timezone: z.string().nullish(),
  language: z.string().optional(),
  weeklyGoalXP: z.number().int().positive().optional(),
});

const notifSchema = z.object({
  marketingEmails: z.boolean().optional(),
  productUpdates: z.boolean().optional(),
  weeklyDigest: z.boolean().optional(),
  pushAnnouncements: z.boolean().optional(),
});

const pmSchema = z.object({
  brand: z.string().min(1),
  last4: z.string().length(4),
  expMonth: z.number().int().min(1).max(12),
  expYear: z.number().int().min(2024).max(2099),
  holderName: z.string().optional(),
});

const subSchema = z.object({ tier: z.enum(["FREE", "PREMIUM", "PRO"]) });

export async function get(request: FastifyRequest) {
  return service.get(request.currentUser!.studentProfileId!);
}

export async function updateProfile(request: FastifyRequest) {
  const body = updateProfileSchema.parse(request.body);
  await service.updateProfile(request.currentUser!.studentProfileId!, {
    ...body,
    phone: body.phone ?? undefined,
    location: body.location ?? undefined,
    bio: body.bio ?? undefined,
    avatarUrl: body.avatarUrl ?? undefined,
    headline: body.headline ?? undefined,
    timezone: body.timezone ?? undefined,
  });
  return { ok: true };
}

export async function updateNotifications(request: FastifyRequest) {
  const body = notifSchema.parse(request.body);
  await service.updateNotifications(request.currentUser!.studentProfileId!, body);
  return { ok: true };
}

export async function addPaymentMethod(request: FastifyRequest) {
  const body = pmSchema.parse(request.body);
  const pm = await service.addPaymentMethod(request.currentUser!.studentProfileId!, body);
  return { paymentMethod: pm };
}

export async function removePaymentMethod(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  await service.removePaymentMethod(request.currentUser!.studentProfileId!, id);
  return { ok: true };
}

export async function setDefaultPaymentMethod(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  await service.setDefaultPaymentMethod(request.currentUser!.studentProfileId!, id);
  return { ok: true };
}

export async function setSubscription(request: FastifyRequest) {
  const { tier } = subSchema.parse(request.body);
  await service.setSubscription(request.currentUser!.studentProfileId!, tier);
  return { ok: true };
}
