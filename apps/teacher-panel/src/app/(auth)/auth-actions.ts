"use server";

import { apiPost } from "@/lib/api";

export async function forgotPasswordAction(email: string) {
  if (!email) return;
  try {
    await apiPost("/api/teacher/auth/forgot-password", { email }, { noAuth: true });
  } catch {
    /* never reveal whether email exists */
  }
}

export async function resetPasswordAction(
  token: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  try {
    const res = await apiPost<{ ok: boolean; reason?: string }>(
      "/api/teacher/auth/reset-password",
      { token, password },
      { noAuth: true },
    );
    if (!res.ok) return { ok: false, error: reasonText(res.reason) };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not reset password." };
  }
}

function reasonText(reason?: string): string {
  if (reason === "expired") return "This link has expired. Please request a new one.";
  if (reason === "used") return "This link has already been used.";
  return "This link is invalid. Please request a new one.";
}
