import { apiGet } from "@/lib/api";
import { Star } from "lucide-react";
import { ReviewItem } from "./review-item";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Response = {
  summary: {
    average: number;
    total: number;
    histogram: Record<string, number>;
    sentiment: string[];
    topPercent: number | null;
  };
  items: {
    id: string;
    rating: number;
    comment: string | null;
    status: "PENDING" | "APPROVED" | "REJECTED";
    teacherResponse: string | null;
    respondedAt: string | null;
    helpfulCount: number;
    createdAt: string;
    student: {
      id: string;
      name: string;
      avatarUrl: string | null;
      enrolledAt?: string;
      progress: number;
    };
  }[];
};

export default async function ReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string; sortBy?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const qs = new URLSearchParams();
  if (sp.status) qs.set("status", sp.status);
  if (sp.sortBy) qs.set("sortBy", sp.sortBy);
  const data = await apiGet<Response>(`/api/teacher/courses/${id}/reviews?${qs.toString()}`);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]">
        <div className="surface-card p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Average rating
          </p>
          <div className="mt-3 flex items-end gap-3">
            <p className="font-headline text-5xl font-extrabold text-on-surface">
              {data.summary.average.toFixed(2)}
            </p>
            <div className="mb-2 flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-4 w-4 ${
                    n <= Math.round(data.summary.average)
                      ? "fill-tertiary text-tertiary"
                      : "text-outline-variant"
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="text-sm text-on-surface-variant">{data.summary.total} reviews</p>
          {data.summary.topPercent && (
            <p className="mt-2 text-xs font-bold text-secondary">
              Top {data.summary.topPercent}% of courses
            </p>
          )}
        </div>

        <div className="surface-card p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Rating distribution
          </p>
          <ul className="mt-4 space-y-2">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = data.summary.histogram[String(n)] ?? 0;
              const pct = data.summary.total ? (count / data.summary.total) * 100 : 0;
              return (
                <li key={n} className="flex items-center gap-3 text-sm">
                  <span className="flex w-6 items-center gap-1 text-xs font-bold text-on-surface-variant">
                    {n}
                    <Star className="h-3 w-3 fill-tertiary text-tertiary" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-10 text-right text-xs text-on-surface-variant">{count}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            {data.summary.sentiment.map((s) => (
              <span key={s} className="chip bg-primary/10 text-primary">
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      <nav className="flex items-center gap-2">
        {[
          { label: "All reviews", val: "" },
          { label: "Awaiting response", val: "unanswered" },
          { label: "5-star", val: "five-star" },
        ].map((o) => (
          <Link
            key={o.label}
            href={`/courses/${id}/reviews${o.val ? `?status=${o.val}` : ""}`}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
              (sp.status ?? "") === o.val
                ? "border-primary bg-primary text-on-primary"
                : "border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            {o.label}
          </Link>
        ))}
      </nav>

      <div className="space-y-4">
        {data.items.length === 0 && (
          <div className="surface-card flex flex-col items-center gap-2 py-16 text-center text-on-surface-variant">
            <Star className="h-8 w-8" />
            <p className="font-semibold">No reviews yet</p>
            <p className="text-sm">When students leave reviews, they'll appear here.</p>
          </div>
        )}
        {data.items.map((r) => (
          <ReviewItem key={r.id} r={r} courseId={id} />
        ))}
      </div>
    </div>
  );
}
