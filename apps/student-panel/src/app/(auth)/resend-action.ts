"use server";

import { apiPost } from "@/lib/api";

/** Authenticated: resend the email-verification link to the current user. */
export async function resendVerificationAction(): Promise<{ ok: boolean; sent: boolean }> {
  return apiPost<{ ok: boolean; sent: boolean }>("/api/student/auth/resend-verification", {});
}
