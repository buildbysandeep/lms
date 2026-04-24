"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiDelete, apiPost, ApiError } from "@/lib/api";

export async function removeFromWishlist(courseId: string) {
  await apiDelete(`/api/student/wishlist/${courseId}`);
  revalidatePath("/wishlist");
}

export async function enrollFromWishlist(courseId: string) {
  try {
    const data = await apiPost<{ paymentRequired?: boolean; paymentUrl?: string }>(
      `/api/student/catalog/courses/${courseId}/enroll`,
    );
    if (data.paymentRequired && data.paymentUrl) {
      redirect(data.paymentUrl);
    }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      redirect("/login");
    }
    throw e;
  }
  revalidatePath("/wishlist");
  revalidatePath("/my-courses");
}
