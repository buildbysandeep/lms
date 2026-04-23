"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPost } from "@/lib/api";

export async function removeFromWishlist(courseId: string) {
  await apiDelete(`/api/student/wishlist/${courseId}`);
  revalidatePath("/wishlist");
}

export async function enrollFromWishlist(courseId: string) {
  await apiPost(`/api/student/catalog/courses/${courseId}/enroll`);
  revalidatePath("/wishlist");
  revalidatePath("/my-courses");
}
