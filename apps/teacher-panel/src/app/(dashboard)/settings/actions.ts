"use server";

import { revalidatePath } from "next/cache";
import { apiPatch, apiPost, ApiError } from "@/lib/api";

export type ActionResult = { ok: true } | { error: string };

export async function updateAccountAction(formData: FormData): Promise<ActionResult> {
  try {
    await apiPatch("/api/teacher/profile/", {
      name: String(formData.get("name") ?? "").trim() || undefined,
      phone: formData.get("phone") ? String(formData.get("phone")).trim() : null,
      location: formData.get("location") ? String(formData.get("location")).trim() : null,
    });
    revalidatePath("/settings");
    revalidatePath("/profile");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not update account" };
  }
}

export async function updateTwoFactorAction(enabled: boolean): Promise<ActionResult> {
  try {
    await apiPatch("/api/teacher/profile/security", { twoFactorEnabled: enabled });
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not update security settings" };
  }
}

export async function updateNotificationPrefsAction(
  prefs: Record<string, boolean>,
): Promise<ActionResult> {
  try {
    await apiPatch("/api/teacher/profile/notifications", prefs);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not update notification preferences" };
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
    await apiPost("/api/teacher/auth/change-password", { currentPassword, newPassword });
    return { ok: true };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not update password" };
  }
}
