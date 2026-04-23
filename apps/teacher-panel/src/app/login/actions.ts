"use server";

import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";
import { loginTeacher } from "@/lib/auth";

export type LoginState = { error?: string } | null;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirectTo") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    await loginTeacher(email, password);
  } catch (err) {
    if (err instanceof ApiError) {
      return { error: err.message || "Invalid credentials." };
    }
    return { error: "Unable to sign in. Please try again." };
  }
  redirect(redirectTo);
}
