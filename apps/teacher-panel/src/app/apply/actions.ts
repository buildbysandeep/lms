"use server";

import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";
import { applyTeacher } from "@/lib/auth";

export type ApplyState = { error?: string } | null;

export async function applyAction(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const headline = String(formData.get("headline") ?? "").trim();
  const expertise = String(formData.get("expertise") ?? "").trim();

  if (!name || !email || !password) {
    return { error: "Name, email and password are required." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  try {
    await applyTeacher({ name, email, password, headline, expertise });
  } catch (err) {
    if (err instanceof ApiError) {
      return { error: err.message || "Could not submit application." };
    }
    return { error: "Unable to submit application. Please try again." };
  }
  // New instructors land on the dashboard; their profile is PENDING approval.
  redirect("/dashboard?welcome=1");
}
