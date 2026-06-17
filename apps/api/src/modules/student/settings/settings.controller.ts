import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./settings.service.js";
import { badRequest } from "../../../lib/errors.js";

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

export async function addPaymentMethod(_request: FastifyRequest) {
  throw badRequest(
    "Saved cards are not stored in the LMS. Complete checkout with the payment provider when you enroll in a paid course.",
    "PAYMENT_METHOD_NOT_SUPPORTED",
  );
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

export async function updateSecurity(request: FastifyRequest) {
  const body = z.object({ twoFactorEnabled: z.boolean() }).parse(request.body);
  await service.updateSecurity(request.currentUser!.studentProfileId!, body.twoFactorEnabled);
  return { ok: true };
}
