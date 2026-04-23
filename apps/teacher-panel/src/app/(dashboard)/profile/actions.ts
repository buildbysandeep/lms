"use server";

import { revalidatePath } from "next/cache";
import { apiPatch } from "@/lib/api";

export async function updateProfileAction(data: Record<string, unknown>) {
  await apiPatch(`/api/teacher/profile/`, data);
  revalidatePath("/profile");
}
