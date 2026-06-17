import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock, Users } from "lucide-react";
import { api } from "@/lib/api";
import { formatNumber, initials, relativeTime } from "@lms/ui";
import { CourseDetailShell } from "@/components/course-detail/shell";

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

function Stat({ Icon, label, value }: { Icon: typeof Users; label: string; value: string }) {
  return (
    <div className="surface-card p-4">
      <div className="flex items-center gap-2 text-on-surface-variant">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-2 font-headline text-2xl font-extrabold">{value}</p>
    </div>
  );
}

export default function CourseStudentsPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;

  const { data, isLoading } = useQuery<Response>({
    queryKey: ["admin-course-students", id],
    queryFn: async () => (await api.get<Response>(`/admin/courses/${id}/students`)).data,
    enabled: Boolean(id),
  });

  return (
    <CourseDetailShell>
      <div className="space-y-6">
        {isLoading || !data?.stats ? (
          <p className="text-sm text-on-surface-variant">Loading students…</p>
        ) : (
          <>
            <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Stat Icon={Users} label="Total learners" value={formatNumber(data.stats.learners)} />
              <Stat Icon={CheckCircle2} label="Avg progress" value={`${data.stats.avgProgress}%`} />
              <Stat Icon={Clock} label="Active today" value={formatNumber(data.stats.activeToday)} />
              <Stat Icon={AlertTriangle} label="Inactive 7d+" value={formatNumber(data.stats.inactive7)} />
            </section>

            <div className="surface-card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="border-b border-outline-variant/40 bg-surface-container-low text-left text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Progress</th>
                    <th className="px-4 py-3">Band</th>
                    <th className="px-4 py-3">Last active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {data.items.map((s) => (
                    <tr key={s.enrollmentId}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {s.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={s.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {initials(s.name)}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold">{s.name}</p>
                            <p className="text-xs text-on-surface-variant">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">{s.progress}%</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${BAND_STYLES[s.band] ?? BAND_STYLES["on-track"]}`}
                        >
                          {s.band.replace("-", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-on-surface-variant">
                        {s.lastActive ? relativeTime(s.lastActive) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </CourseDetailShell>
  );
}
