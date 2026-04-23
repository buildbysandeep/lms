"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPatch, apiPost, ApiError } from "@/lib/api";

export type ActionResult = { ok: true } | { error: string };

function handleApiError(err: unknown): ActionResult {
  if (err instanceof ApiError) return { error: err.message };
  return { error: "Unexpected error" };
}

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  try {
    await apiPatch("/api/student/settings/profile", {
      name: String(formData.get("name") ?? "").trim() || undefined,
      phone: formData.get("phone") ? String(formData.get("phone")) : null,
      location: formData.get("location") ? String(formData.get("location")) : null,
      bio: formData.get("bio") ? String(formData.get("bio")) : null,
      headline: formData.get("headline") ? String(formData.get("headline")) : null,
      timezone: formData.get("timezone") ? String(formData.get("timezone")) : null,
      language: formData.get("language") ? String(formData.get("language")) : undefined,
      weeklyGoalXP: formData.get("weeklyGoalXP")
        ? Number(formData.get("weeklyGoalXP"))
        : undefined,
    });
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return handleApiError(err);
  }
}

export async function updateNotificationsAction(formData: FormData): Promise<ActionResult> {
  try {
    await apiPatch("/api/student/settings/notifications", {
      marketingEmails: formData.get("marketingEmails") === "on",
      productUpdates: formData.get("productUpdates") === "on",
      weeklyDigest: formData.get("weeklyDigest") === "on",
      pushAnnouncements: formData.get("pushAnnouncements") === "on",
    });
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return handleApiError(err);
  }
}

export async function addPaymentMethodAction(formData: FormData): Promise<ActionResult> {
  try {
    await apiPost("/api/student/settings/payment-methods", {
      brand: String(formData.get("brand") ?? "Visa"),
      last4: String(formData.get("last4") ?? ""),
      expMonth: Number(formData.get("expMonth") ?? 0),
      expYear: Number(formData.get("expYear") ?? 0),
      holderName: String(formData.get("holderName") ?? "") || undefined,
    });
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return handleApiError(err);
  }
}

export async function removePaymentMethodAction(id: string): Promise<ActionResult> {
  try {
    await apiDelete(`/api/student/settings/payment-methods/${id}`);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return handleApiError(err);
  }
}

export async function setDefaultPaymentMethodAction(id: string): Promise<ActionResult> {
  try {
    await apiPost(`/api/student/settings/payment-methods/${id}/default`);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return handleApiError(err);
  }
}

export async function setSubscriptionAction(
  tier: "FREE" | "PREMIUM" | "PRO",
): Promise<ActionResult> {
  try {
    await apiPost("/api/student/settings/subscription", { tier });
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return handleApiError(err);
  }
}

export async function changePasswordAction(formData: FormData): Promise<ActionResult> {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (!currentPassword || !newPassword) return { error: "All fields are required" };
  if (newPassword.length < 8) return { error: "Password must be at least 8 characters" };
  if (newPassword !== confirmPassword) return { error: "Passwords do not match" };
  try {
    await apiPost("/api/student/auth/change-password", { currentPassword, newPassword });
    return { ok: true };
  } catch (err) {
    return handleApiError(err);
  }
}
