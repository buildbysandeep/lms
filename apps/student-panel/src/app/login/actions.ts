"use server";

import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";
import { loginStudent, signupStudent } from "@/lib/auth";

export type AuthState = { error?: string } | null;

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirectTo") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    await loginStudent(email, password);
  } catch (err) {
    if (err instanceof ApiError) {
      return { error: err.message || "Invalid credentials." };
    }
    return { error: "Unable to sign in. Please try again." };
  }
  redirect(redirectTo);
}

export async function signupAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("name") ?? "").trim();

  if (!email || !password || !name) {
    return { error: "Name, email and password are required." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  try {
    await signupStudent(email, password, name);
  } catch (err) {
    if (err instanceof ApiError) {
      return { error: err.message };
    }
    return { error: "Unable to sign up. Please try again." };
  }
  redirect("/dashboard");
}
