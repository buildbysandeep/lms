import { apiGet } from "@/lib/api";
import { formatNumber, initials, relativeTime } from "@lms/ui";
import { Users, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

type Response = {
  items: {
    enrollmentId: string;
    studentId: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    progress: number;
    status: string;
    band: string;
    lastActive: string | null;
    enrolledAt: string;
  }[];
  total: number;
  page: number;
  pageSize: number;
  stats: {
    learners: number;
    avgProgress: number;
    activeToday: number;
    inactive7: number;
    bandCount: Record<string, number>;
  };
};

const BAND_STYLES: Record<string, string> = {
  completed: "bg-secondary/10 text-secondary",
  accelerated: "bg-primary/10 text-primary",
  "on-track": "bg-tertiary/10 text-tertiary",
  struggling: "bg-error-container/60 text-on-error-container",
  "not-started": "bg-surface-container-high text-on-surface-variant",
};

export default async function CourseStudentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; band?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const qs = new URLSearchParams();
  if (sp.q) qs.set("q", sp.q);
  if (sp.band) qs.set("band", sp.band);
  const data = await apiGet<Response>(
    `/api/teacher/courses/${id}/students?${qs.toString()}`,
  );

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat Icon={Users} label="Total learners" value={formatNumber(data.stats.learners)} />
        <Stat Icon={CheckCircle2} label="Avg progress" value={`${data.stats.avgProgress}%`} />
        <Stat Icon={Clock} label="Active today" value={formatNumber(data.stats.activeToday)} />
        <Stat
          Icon={AlertTriangle}
          label="Inactive 7d+"
          value={formatNumber(data.stats.inactive7)}
        />
      </section>

      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-outline-variant/40 p-4">
          <form className="flex items-center gap-2">
            <input
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Search by name or email…"
              className="w-64 rounded-full border-none bg-surface-container-highest px-4 py-2 text-sm focus:ring-2 focus:ring-primary/40"
            />
            <select
              name="band"
              defaultValue={sp.band ?? ""}
              className="rounded-full border-none bg-surface-container-highest px-4 py-2 text-sm focus:ring-2 focus:ring-primary/40"
            >
              <option value="">All progress</option>
              <option value="accelerated">Accelerated (80%+)</option>
              <option value="on-track">On track</option>
              <option value="struggling">Struggling</option>
              <option value="completed">Completed</option>
              <option value="not-started">Not started</option>
            </select>
            <button
              type="submit"
              className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-on-primary"
            >
              Apply
            </button>
          </form>
          <p className="text-xs text-on-surface-variant">
            Showing {data.items.length} of {data.total}
          </p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-surface-container-low text-left text-xs uppercase tracking-wider text-on-surface-variant">
            <tr>
              <th className="px-6 py-3 font-bold">Student</th>
              <th className="px-6 py-3 font-bold">Progress</th>
              <th className="px-6 py-3 font-bold">Status</th>
              <th className="px-6 py-3 font-bold">Last active</th>
              <th className="px-6 py-3 font-bold">Enrolled</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((s) => (
              <tr key={s.enrollmentId} className="border-t border-outline-variant/30">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {s.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.avatarUrl}
                        alt={s.name}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {initials(s.name)}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-xs text-on-surface-variant">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-surface-container-high">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${s.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold">{s.progress}%</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`chip ${BAND_STYLES[s.band] ?? BAND_STYLES["on-track"]}`}>
                    {s.band}
                  </span>
                </td>
                <td className="px-6 py-4 text-on-surface-variant">
                  {s.lastActive ? relativeTime(s.lastActive) : "—"}
                </td>
                <td className="px-6 py-4 text-on-surface-variant">
                  {relativeTime(s.enrolledAt)}
                </td>
              </tr>
            ))}
            {data.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                  No students match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Stat({
  Icon,
  label,
  value,
}: {
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="surface-card p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </p>
      <p className="mt-1 font-headline text-xl font-extrabold text-on-surface">{value}</p>
    </div>
  );
}
