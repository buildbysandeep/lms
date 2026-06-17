import Link from "next/link";
import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import { DollarSign, Star, TrendingUp, Users } from "lucide-react";
import { api } from "@/lib/api";
import { formatCurrency, formatNumber, initials, relativeTime } from "@lms/ui";
import { CourseDetailShell } from "@/components/course-detail/shell";
import { AnalyticsCharts } from "@/components/course-detail/analytics/charts";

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
  trend,
  suffix,
}: {
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  trend?: number;
  suffix?: string;
}) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-start justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        {typeof trend === "number" && (
          <span
            className={`chip ${
              trend >= 0
                ? "bg-secondary/10 text-secondary"
                : "bg-error-container/60 text-on-error-container"
            }`}
          >
            {trend >= 0 ? "+" : ""}
            {trend.toFixed(1)}%
          </span>
        )}
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </p>
      <p className="mt-1 font-headline text-xl font-extrabold text-on-surface">
        {value}
        {suffix && <span className="text-xs font-semibold text-on-surface-variant">{suffix}</span>}
      </p>
    </div>
  );
}

export default function CourseAnalyticsPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const range = router.query.range === "6m" ? "6m" : "30d";

  const { data, isLoading } = useQuery<Analytics>({
    queryKey: ["admin-course-analytics", id, range],
    queryFn: async () =>
      (await api.get<Analytics>(`/admin/courses/${id}/analytics?range=${range}`)).data,
    enabled: Boolean(id),
  });

  return (
    <CourseDetailShell>
      {isLoading || !data ? (
        <p className="text-sm text-on-surface-variant">Loading analytics…</p>
      ) : (
        <div className="space-y-6">
          <nav className="flex items-center gap-2">
            {(["30d", "6m"] as const).map((r) => (
              <Link
                key={r}
                href={`/courses/${id}/analytics?range=${r}`}
                className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                  range === r
                    ? "bg-primary text-on-primary"
                    : "border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                {r === "30d" ? "Last 30 days" : "Last 6 months"}
              </Link>
            ))}
          </nav>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Kpi
              Icon={DollarSign}
              label="Revenue"
              value={formatCurrency(data.kpis.totalRevenueCents)}
              trend={data.kpis.revenueTrendPct}
            />
            <Kpi
              Icon={Users}
              label="Enrollments"
              value={formatNumber(data.kpis.enrollments)}
              trend={data.kpis.enrollmentTrendPct}
            />
            <Kpi Icon={TrendingUp} label="Completion rate" value={`${data.kpis.completionRate}%`} />
            <Kpi
              Icon={Star}
              label="Avg rating"
              value={data.kpis.avgRating.toFixed(2)}
              suffix={` · ${data.kpis.reviewCount} reviews`}
            />
          </section>

          <AnalyticsCharts growth={data.enrollmentGrowth} funnel={data.funnel} />

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="surface-card p-6">
              <h3 className="font-headline text-lg font-bold">Top lessons</h3>
              <p className="text-sm text-on-surface-variant">By engagement</p>
              <ul className="mt-4 divide-y divide-outline-variant/40">
                {data.topLessons.map((l, i) => (
                  <li key={l.id} className="flex items-center gap-3 py-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{l.title}</p>
                      <p className="truncate text-xs text-on-surface-variant">{l.moduleTitle}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">{l.engagement}%</p>
                      <p className="text-xs text-on-surface-variant">★ {l.rating}</p>
                    </div>
                  </li>
                ))}
                {data.topLessons.length === 0 && (
                  <li className="py-6 text-sm text-on-surface-variant">No lessons yet.</li>
                )}
              </ul>
            </div>

            <div className="surface-card p-6">
              <h3 className="font-headline text-lg font-bold">Recent engagement</h3>
              <p className="text-sm text-on-surface-variant">Most recent learner activity</p>
              <ul className="mt-4 divide-y divide-outline-variant/40">
                {data.engagement.map((e, i) => (
                  <li key={i} className="flex items-center gap-3 py-3">
                    {e.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={e.avatarUrl}
                        alt={e.name}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {initials(e.name)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{e.name}</p>
                      <p className="text-xs text-on-surface-variant">
                        {e.status} · {e.lastActive ? relativeTime(e.lastActive) : "never"}
                      </p>
                    </div>
                    <div className="w-24">
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                        <div className="h-full bg-primary" style={{ width: `${e.progress}%` }} />
                      </div>
                      <p className="mt-1 text-right text-[10px] text-on-surface-variant">
                        {e.progress}%
                      </p>
                    </div>
                  </li>
                ))}
                {data.engagement.length === 0 && (
                  <li className="py-6 text-sm text-on-surface-variant">No engagement yet.</li>
                )}
              </ul>
            </div>
          </section>
        </div>
      )}
    </CourseDetailShell>
  );
}
