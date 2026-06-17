import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import { DollarSign, Star, TrendingUp, Users } from "lucide-react";
import { api } from "@/lib/api";
import { formatCurrency, formatNumber, initials, relativeTime } from "@lms/ui";
import { CourseDetailShell } from "@/components/course-detail/shell";

type Analytics = {
  course: { title: string };
  kpis: {
    totalRevenueCents: number;
    revenueTrendPct: number;
    enrollments: number;
    enrollmentTrendPct: number;
    completionRate: number;
    reviewCount: number;
    avgRating: number;
  };
  enrollmentGrowth: { label: string; enrollments: number }[];
  funnel: { step: string; count: number; pct: number }[];
  topLessons: {
    id: string;
    title: string;
    moduleTitle: string;
    engagement: number;
    rating: number;
  }[];
  engagement: {
    name: string;
    avatarUrl: string | null;
    status: string;
    progress: number;
    lastActive: string | null;
  }[];
};

function Kpi({
  Icon,
  label,
  value,
  suffix,
}: {
  Icon: typeof Users;
  label: string;
  value: string;
  suffix?: string;
}) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-center gap-2 text-on-surface-variant">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-2 font-headline text-2xl font-extrabold">
        {value}
        {suffix && <span className="text-sm font-normal text-on-surface-variant">{suffix}</span>}
      </p>
    </div>
  );
}

export default function CourseAnalyticsPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;

  const { data, isLoading } = useQuery<Analytics>({
    queryKey: ["admin-course-analytics", id],
    queryFn: async () => (await api.get<Analytics>(`/admin/courses/${id}/analytics`)).data,
    enabled: Boolean(id),
  });

  return (
    <CourseDetailShell>
      {isLoading || !data ? (
        <p className="text-sm text-on-surface-variant">Loading analytics…</p>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Kpi
              Icon={DollarSign}
              label="Revenue (30d)"
              value={formatCurrency(data.kpis.totalRevenueCents)}
            />
            <Kpi Icon={Users} label="Enrollments" value={formatNumber(data.kpis.enrollments)} />
            <Kpi Icon={TrendingUp} label="Completion rate" value={`${data.kpis.completionRate}%`} />
            <Kpi
              Icon={Star}
              label="Avg rating"
              value={data.kpis.avgRating.toFixed(2)}
              suffix={` · ${data.kpis.reviewCount} reviews`}
            />
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="surface-card p-6">
              <h3 className="font-headline text-lg font-bold">Enrollment funnel</h3>
              <ul className="mt-4 space-y-3">
                {data.funnel.map((f) => (
                  <li key={f.step}>
                    <div className="flex justify-between text-sm">
                      <span>{f.step}</span>
                      <span className="font-bold">{f.count}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-surface-container-high">
                      <div
                        className="h-2 rounded-full bg-primary"
                        style={{ width: `${f.pct}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="surface-card p-6">
              <h3 className="font-headline text-lg font-bold">Top lessons</h3>
              <ul className="mt-4 divide-y divide-outline-variant/40">
                {data.topLessons.map((l, i) => (
                  <li key={l.id} className="flex items-center gap-3 py-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{l.title}</p>
                      <p className="text-xs text-on-surface-variant">{l.moduleTitle}</p>
                    </div>
                    <span className="text-xs font-bold text-on-surface-variant">{l.engagement}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="surface-card p-6">
            <h3 className="font-headline text-lg font-bold">Recent engagement</h3>
            <ul className="mt-4 divide-y divide-outline-variant/40">
              {data.engagement.map((e) => (
                <li key={e.name} className="flex items-center gap-3 py-3">
                  {e.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {initials(e.name)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{e.name}</p>
                    <p className="text-xs text-on-surface-variant">{e.progress}% · {e.status}</p>
                  </div>
                  <span className="text-xs text-on-surface-variant">
                    {e.lastActive ? relativeTime(e.lastActive) : "—"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </CourseDetailShell>
  );
}
