import { useRouter } from "next/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Star, X } from "lucide-react";
import { api } from "@/lib/api";
import { initials, relativeTime } from "@lms/ui";
import { Button } from "@lms/ui";
import { toast } from "sonner";
import { CourseDetailShell } from "@/components/course-detail/shell";

type ReviewItem = {
  id: string;
  rating: number;
  comment: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  moderatedAt: string | null;
  teacherResponse: string | null;
  respondedAt: string | null;
  helpfulCount: number;
  createdAt: string;
  student: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
};

type Response = {
  summary: {
    average: number;
    total: number;
    pending: number;
    rejected: number;
    histogram: Record<string, number>;
  };
  items: ReviewItem[];
};

const STATUS_CHIP: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  APPROVED: "bg-secondary/10 text-secondary",
  REJECTED: "bg-error-container/60 text-on-error-container",
};

export default function CourseReviewsPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<Response>({
    queryKey: ["admin-course-reviews", id],
    queryFn: async () => (await api.get<Response>(`/admin/courses/${id}/reviews`)).data,
    enabled: Boolean(id),
  });

  const moderate = useMutation({
    mutationFn: async ({ reviewId, status }: { reviewId: string; status: "APPROVED" | "REJECTED" }) =>
      (await api.patch(`/admin/reviews/${reviewId}/status`, { status })).data,
    onSuccess: (_, vars) => {
      toast.success(vars.status === "APPROVED" ? "Review approved" : "Review rejected");
      queryClient.invalidateQueries({ queryKey: ["admin-course-reviews", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-course", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  return (
    <CourseDetailShell>
      {isLoading || !data ? (
        <p className="text-sm text-on-surface-variant">Loading reviews…</p>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Published avg
              </p>
              <div className="mt-2 flex items-end gap-2">
                <p className="font-headline text-4xl font-extrabold">{data.summary.average.toFixed(2)}</p>
                <div className="mb-1 flex">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${
                        n <= Math.round(data.summary.average)
                          ? "fill-tertiary text-tertiary"
                          : "text-outline-variant"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm text-on-surface-variant">{data.summary.total} approved</p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Pending approval
              </p>
              <p className="mt-2 font-headline text-4xl font-extrabold text-amber-700">
                {data.summary.pending}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Rejected
              </p>
              <p className="mt-2 font-headline text-4xl font-extrabold">{data.summary.rejected}</p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Rating breakdown
              </p>
              <ul className="mt-3 space-y-1 text-xs">
                {[5, 4, 3, 2, 1].map((n) => (
                  <li key={n} className="flex items-center gap-2">
                    <span className="w-3">{n}</span>
                    <div className="h-1.5 flex-1 rounded-full bg-surface-container-high">
                      <div
                        className="h-1.5 rounded-full bg-tertiary"
                        style={{
                          width: `${data.summary.total ? ((data.summary.histogram[String(n)] ?? 0) / data.summary.total) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span className="w-6 text-right text-on-surface-variant">
                      {data.summary.histogram[String(n)] ?? 0}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <div className="space-y-4">
            {data.items.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No reviews yet.</p>
            ) : (
              data.items.map((r) => (
                <div key={r.id} className="surface-card p-6">
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {r.student.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={r.student.avatarUrl}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {initials(r.student.name)}
                        </div>
                      )}
                      <div>
                        <p className="font-semibold">{r.student.name}</p>
                        <p className="text-xs text-on-surface-variant">{r.student.email}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`h-3.5 w-3.5 ${
                                  n <= r.rating ? "fill-tertiary text-tertiary" : "text-outline-variant"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-on-surface-variant">
                            {relativeTime(r.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_CHIP[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </header>

                  {r.comment && (
                    <p className="mt-3 whitespace-pre-wrap text-sm text-on-surface">{r.comment}</p>
                  )}

                  {r.teacherResponse && (
                    <div className="mt-4 rounded-xl border-l-4 border-l-primary bg-primary/5 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        Instructor response
                        {r.respondedAt && ` · ${relativeTime(r.respondedAt)}`}
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm">{r.teacherResponse}</p>
                    </div>
                  )}

                  {r.status === "PENDING" && (
                    <div className="mt-4 flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => moderate.mutate({ reviewId: r.id, status: "APPROVED" })}
                        disabled={moderate.isPending}
                      >
                        <Check className="mr-1 h-4 w-4" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moderate.mutate({ reviewId: r.id, status: "REJECTED" })}
                        disabled={moderate.isPending}
                      >
                        <X className="mr-1 h-4 w-4" /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </CourseDetailShell>
  );
}
