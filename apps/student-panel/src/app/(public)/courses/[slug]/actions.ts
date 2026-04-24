"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiPost, apiDelete, ApiError } from "@/lib/api";

export async function enrollAction(courseId: string) {
  try {
    const data = await apiPost<{ paymentRequired?: boolean; paymentUrl?: string }>(
      `/api/student/catalog/courses/${courseId}/enroll`,
    );
    if (data.paymentRequired && data.paymentUrl) {
      redirect(data.paymentUrl);
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect("/login");
    }
    throw err;
  }
  redirect(`/learn/${courseId}`);
}

export async function toggleWishlistAction(courseId: string, currentlyInWishlist: boolean) {
  try {
    if (currentlyInWishlist) {
      await apiDelete(`/api/student/wishlist/${courseId}`);
    } else {
      await apiPost(`/api/student/wishlist`, { courseId });
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect("/login");
    }
    throw err;
  }
  revalidatePath("/wishlist");
  return !currentlyInWishlist;
}
