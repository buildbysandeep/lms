"use server";

import { apiPost } from "@/lib/api";
import { ApiError } from "@/lib/api";

type Result = { ok: boolean; error?: string };

export async function verifyEmailAction(token: string): Promise<Result> {
  try {
    const res = await apiPost<{ ok: boolean; reason?: string }>(
      "/api/student/auth/verify-email",
      { token },
      { noAuth: true },
    );
    if (!res.ok) {
      return { ok: false, error: reasonText(res.reason) };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Verification failed." };
  }
}

export async function forgotPasswordAction(email: string): Promise<Result> {
  if (!email) return { ok: false, error: "Email is required." };
  try {
    await apiPost("/api/student/auth/forgot-password", { email }, { noAuth: true });
    return { ok: true };
  } catch {
    // Never reveal whether the email exists.
    return { ok: true };
  }
}

export async function resetPasswordAction(token: string, password: string): Promise<Result> {
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  try {
    const res = await apiPost<{ ok: boolean; reason?: string }>(
      "/api/student/auth/reset-password",
      { token, password },
      { noAuth: true },
    );
    if (!res.ok) return { ok: false, error: reasonText(res.reason) };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? err.message : "Could not reset password." };
  }
}

function reasonText(reason?: string): string {
  if (reason === "expired") return "This link has expired. Please request a new one.";
  if (reason === "used") return "This link has already been used.";
  return "This link is invalid. Please request a new one.";
}
