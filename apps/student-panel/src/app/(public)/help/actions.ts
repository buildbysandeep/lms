"use server";

import { revalidatePath } from "next/cache";
import { apiPost, ApiError } from "@/lib/api";

export type TicketState = { ok?: true; error?: string } | null;

export async function submitTicketAction(
  _prev: TicketState,
  formData: FormData,
): Promise<TicketState> {
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() || undefined;
  if (subject.length < 3 || body.length < 5) {
    return { error: "Please fill in both the subject and details." };
  }
  try {
    await apiPost("/api/student/help/tickets", { subject, body, category });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    return { error: "Could not submit ticket." };
  }
  revalidatePath("/help");
  return { ok: true };
}
