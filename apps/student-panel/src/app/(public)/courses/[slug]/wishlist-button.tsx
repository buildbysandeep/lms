"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleWishlistAction } from "./actions";

export function WishlistButton({
  courseId,
  initial,
}: {
  courseId: string;
  initial: boolean;
}) {
  const [inWishlist, setInWishlist] = useState(initial);
  const [pending, start] = useTransition();

  return (
    <button
      onClick={() =>
        start(async () => {
          try {
            const next = await toggleWishlistAction(courseId, inWishlist);
            setInWishlist(!!next);
            toast.success(next ? "Added to wishlist" : "Removed from wishlist");
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not update wishlist");
          }
        })
      }
      disabled={pending}
      className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-colors ${
        inWishlist
          ? "border-error/40 bg-error-container/40 text-on-error-container"
          : "border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-high"
      }`}
    >
      <Heart className={`h-4 w-4 ${inWishlist ? "fill-current" : ""}`} />
      {inWishlist ? "In wishlist" : "Add to wishlist"}
    </button>
  );
}
