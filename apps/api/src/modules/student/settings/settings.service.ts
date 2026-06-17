import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";

export async function get(studentId: string) {
  const profile = await prisma.studentProfile.findUnique({
    where: { id: studentId },
    include: { user: true, paymentMethods: { orderBy: { createdAt: "desc" } } },
  });
  if (!profile) throw notFound("Profile not found");
  return {
    user: {
      id: profile.user.id,
      name: profile.user.name,
      email: profile.user.email,
      phone: profile.user.phone,
      location: profile.user.location,
      bio: profile.user.bio,
      avatarUrl: profile.user.avatarUrl,
    },
    profile: {
      id: profile.id,
      headline: profile.headline,
      timezone: profile.timezone,
      language: profile.language,
      weeklyGoalXP: profile.weeklyGoalXP,
      subscriptionTier: profile.subscriptionTier,
      subscriptionRenewsAt: profile.subscriptionRenewsAt,
    },
    notifications: {
      marketingEmails: profile.marketingEmails,
      productUpdates: profile.productUpdates,
      weeklyDigest: profile.weeklyDigest,
      pushAnnouncements: profile.pushAnnouncements,
    },
    security: {
      twoFactorEnabled: profile.user.twoFactorEnabled,
    },
    paymentMethods: profile.paymentMethods.map((pm) => ({
      id: pm.id,
      brand: pm.brand,
      last4: pm.last4,
      expMonth: pm.expMonth,
      expYear: pm.expYear,
      holderName: pm.holderName,
      isDefault: pm.isDefault,
    })),
  };
}

export type UpdateProfileInput = {
  name?: string;
  phone?: string | null;
  location?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  headline?: string | null;
  timezone?: string | null;
  language?: string;
  weeklyGoalXP?: number;
};

export async function updateProfile(studentId: string, input: UpdateProfileInput) {
  const profile = await prisma.studentProfile.findUnique({ where: { id: studentId } });
  if (!profile) throw notFound("Profile not found");
  await prisma.user.update({
    where: { id: profile.userId },
    data: {
      name: input.name ?? undefined,
      phone: input.phone ?? undefined,
      location: input.location ?? undefined,
      bio: input.bio ?? undefined,
      avatarUrl: input.avatarUrl ?? undefined,
    },
  });
  await prisma.studentProfile.update({
    where: { id: studentId },
    data: {
      headline: input.headline ?? undefined,
      timezone: input.timezone ?? undefined,
      language: input.language ?? undefined,
      weeklyGoalXP: input.weeklyGoalXP ?? undefined,
    },
  });
}

export type NotificationInput = {
  marketingEmails?: boolean;
  productUpdates?: boolean;
  weeklyDigest?: boolean;
  pushAnnouncements?: boolean;
};

export async function updateNotifications(studentId: string, input: NotificationInput) {
  await prisma.studentProfile.update({
    where: { id: studentId },
    data: {
      marketingEmails: input.marketingEmails ?? undefined,
      productUpdates: input.productUpdates ?? undefined,
      weeklyDigest: input.weeklyDigest ?? undefined,
      pushAnnouncements: input.pushAnnouncements ?? undefined,
    },
  });
}

export async function addPaymentMethod(
  studentId: string,
  input: { brand: string; last4: string; expMonth: number; expYear: number; holderName?: string },
) {
  const hasDefault = await prisma.paymentMethod.findFirst({
    where: { studentId, isDefault: true },
  });
  return prisma.paymentMethod.create({
    data: {
      studentId,
      brand: input.brand,
      last4: input.last4,
      expMonth: input.expMonth,
      expYear: input.expYear,
      holderName: input.holderName,
      isDefault: !hasDefault,
    },
  });
}

export async function removePaymentMethod(studentId: string, id: string) {
  const pm = await prisma.paymentMethod.findUnique({ where: { id } });
  if (!pm || pm.studentId !== studentId) throw notFound("Payment method not found");
  await prisma.paymentMethod.delete({ where: { id } });
  if (pm.isDefault) {
    const next = await prisma.paymentMethod.findFirst({
      where: { studentId },
      orderBy: { createdAt: "desc" },
    });
    if (next) {
      await prisma.paymentMethod.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  }
}

export async function setDefaultPaymentMethod(studentId: string, id: string) {
  const pm = await prisma.paymentMethod.findUnique({ where: { id } });
  if (!pm || pm.studentId !== studentId) throw notFound("Payment method not found");
  await prisma.$transaction([
    prisma.paymentMethod.updateMany({ where: { studentId }, data: { isDefault: false } }),
    prisma.paymentMethod.update({ where: { id }, data: { isDefault: true } }),
  ]);
}

export async function setSubscription(
  studentId: string,
  tier: "FREE" | "PREMIUM" | "PRO",
) {
  const renews = tier === "FREE" ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.studentProfile.update({
    where: { id: studentId },
    data: { subscriptionTier: tier, subscriptionRenewsAt: renews },
  });
}

export async function updateSecurity(studentId: string, twoFactorEnabled: boolean) {
  const profile = await prisma.studentProfile.findUnique({ where: { id: studentId } });
  if (!profile) throw notFound("Profile not found");
  await prisma.user.update({
    where: { id: profile.userId },
    data: { twoFactorEnabled },
  });
}
