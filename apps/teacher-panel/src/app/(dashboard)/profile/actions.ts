"use server";

import { revalidatePath } from "next/cache";
import { apiPatch, ApiError } from "@/lib/api";

export type ActionResult = { ok: true } | { error: string };

export async function updateProfileAction(data: Record<string, unknown>) {
  await apiPatch(`/api/teacher/profile/`, data);
  revalidatePath("/profile");
}

export async function updateTwoFactorAction(enabled: boolean): Promise<ActionResult> {
  try {
    await apiPatch("/api/teacher/profile/security", { twoFactorEnabled: enabled });
    revalidatePath("/profile");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not update security settings" };
  }
}
