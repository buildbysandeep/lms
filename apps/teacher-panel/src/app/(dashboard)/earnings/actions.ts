"use server";

import { revalidatePath } from "next/cache";
import { apiPost } from "@/lib/api";

export async function requestPayoutAction(amountCents: number) {
  await apiPost(`/api/teacher/earnings/payouts/request`, { amountCents });
  revalidatePath("/earnings");
}
