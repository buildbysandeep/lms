"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Star } from "lucide-react";
import { toast } from "sonner";
import { enrollFromWishlist, removeFromWishlist } from "./actions";

type Course = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  thumbnailUrl: string | null;
  priceCents: number;
  avgRating: number;
  totalStudents: number;
  level: string | null;
  category: string | null;
  instructor: { name: string; avatarUrl: string | null };
};

export function WishlistCard({ course }: { course: Course }) {
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <div className="surface-card group overflow-hidden">
      <Link
        href={`/courses/${course.slug}`}
        className="block aspect-video bg-cover bg-center"
        style={{
          backgroundImage: course.thumbnailUrl
            ? `url(${course.thumbnailUrl})`
            : "linear-gradient(135deg, #004ac6, #2563eb)",
        }}
      />
      <div className="p-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
          {course.category ?? "Course"}
          {course.level ? ` · ${course.level}` : ""}
        </p>
        <Link href={`/courses/${course.slug}`} className="mt-1 block">
          <h3 className="font-headline text-lg font-extrabold leading-tight group-hover:text-primary">
            {course.title}
          </h3>
        </Link>
        <p className="mt-1 text-xs text-on-surface-variant">By {course.instructor.name}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {course.avgRating.toFixed(1)}{" "}
            <span className="font-normal text-on-surface-variant">
              ({course.totalStudents.toLocaleString()})
            </span>
          </span>
          <p className="font-headline text-base font-extrabold">
            {course.priceCents === 0 ? "Free" : `₹${(course.priceCents / 100).toLocaleString("en-IN")}`}
          </p>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={() =>
              start(async () => {
                try {
                  await enrollFromWishlist(course.id);
                  toast.success("Enrolled! Redirecting…");
                  router.push(`/learn/${course.id}`);
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Could not enroll");
                }
              })
            }
            disabled={pending}
            className="soul-gradient flex-1 rounded-full px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
          >
            Enroll now
          </button>
          <button
            onClick={() =>
              start(async () => {
                try {
                  await removeFromWishlist(course.id);
                  toast.success("Removed from wishlist");
                  router.refresh();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Failed");
                }
              })
            }
            disabled={pending}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-error/40 bg-error-container/40 text-on-error-container hover:bg-error-container"
            title="Remove"
          >
            <Heart className="h-4 w-4 fill-current" />
          </button>
        </div>
      </div>
    </div>
  );
}
