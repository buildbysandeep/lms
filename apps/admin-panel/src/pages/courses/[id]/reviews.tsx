import Link from "next/link";
import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { api } from "@/lib/api";
import { CourseDetailShell } from "@/components/course-detail/shell";
import { ReviewItem } from "@/components/course-detail/reviews/review-item";

type Response = {
  summary: {
    average: number;
    total: number;
    pending: number;
    rejected: number;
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

export default function CourseReviewsPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const statusFilter = typeof router.query.status === "string" ? router.query.status : "";

  const qs = new URLSearchParams();
  if (statusFilter) qs.set("status", statusFilter);
  const queryString = qs.toString();

  const { data, isLoading } = useQuery<Response>({
    queryKey: ["admin-course-reviews", id, statusFilter],
    queryFn: async () =>
      (
        await api.get<Response>(
          `/admin/courses/${id}/reviews${queryString ? `?${queryString}` : ""}`,
        )
      ).data,
    enabled: Boolean(id),
  });

  return (
    <CourseDetailShell>
      {isLoading || !data || !id ? (
        <p className="text-sm text-on-surface-variant">Loading reviews…</p>
      ) : (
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
              <p className="text-sm text-on-surface-variant">{data.summary.total} published</p>
              {data.summary.pending > 0 && (
                <p className="mt-2 text-xs font-bold text-amber-700">
                  {data.summary.pending} awaiting approval
                </p>
              )}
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
                  statusFilter === o.val
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                {o.label}
              </Link>
            ))}
          </nav>

          <div className="space-y-4">
            {data.items.length === 0 ? (
              <div className="surface-card flex flex-col items-center gap-2 py-16 text-center text-on-surface-variant">
                <Star className="h-8 w-8" />
                <p className="font-semibold">No reviews yet</p>
                <p className="text-sm">When students leave reviews, they&apos;ll appear here.</p>
              </div>
            ) : (
              data.items.map((r) => <ReviewItem key={r.id} r={r} courseId={id} />)
            )}
          </div>
        </div>
      )}
    </CourseDetailShell>
  );
}
