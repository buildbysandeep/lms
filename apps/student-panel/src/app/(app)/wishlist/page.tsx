import Link from "next/link";
import { Heart } from "lucide-react";
import { apiGet } from "@/lib/api";
import { WishlistCard } from "./wishlist-item";

export const dynamic = "force-dynamic";

type Item = {
  id: string;
  courseId: string;
  addedAt: string;
  course: {
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    thumbnailUrl: string | null;
    priceCents: number;
    avgRating: number;
    totalStudents: number;
    totalHours: number;
    level: string | null;
    category: string | null;
    instructor: { name: string; avatarUrl: string | null };
  };
};

export default async function WishlistPage() {
  const data = await apiGet<{ items: Item[] }>("/api/student/wishlist");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Wishlist</p>
        <h1 className="font-headline text-4xl font-extrabold">Saved for later</h1>
        <p className="mt-1 text-on-surface-variant">
          Courses you'd love to take when the time is right.
        </p>
      </header>

      {data.items.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <Heart className="mx-auto h-10 w-10 text-primary" />
          <h3 className="mt-3 font-headline text-lg font-extrabold">Your wishlist is empty</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            Browse courses and tap the heart to save them here.
          </p>
          <Link
            href="/catalog"
            className="soul-gradient mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
          >
            Browse catalog
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((i) => (
            <WishlistCard key={i.id} course={i.course} />
          ))}
        </div>
      )}
    </div>
  );
}
