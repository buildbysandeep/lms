import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatNumber, relativeTime } from "@lms/ui";
import { CourseDetailShell } from "@/components/course-detail/shell";

type Announcement = {
  id: string;
  title: string;
  body: string;
  status: "DRAFT" | "SCHEDULED" | "SENT";
  scheduledAt: string | null;
  sentAt: string | null;
  opens: number;
  clicks: number;
  reach: number;
  createdAt: string;
  readCount?: number;
};

type Response = {
  items: Announcement[];
  stats: {
    sent: number;
    scheduled: number;
    draftCount: number;
    avgOpenRate: number;
    activeLearners: number;
  };
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p className="mt-2 font-headline text-2xl font-extrabold">{value}</p>
    </div>
  );
}

export default function CourseAnnouncementsPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;

  const { data, isLoading } = useQuery<Response>({
    queryKey: ["admin-course-announcements", id],
    queryFn: async () => (await api.get<Response>(`/admin/courses/${id}/announcements`)).data,
    enabled: Boolean(id),
  });

  return (
    <CourseDetailShell>
      {isLoading || !data ? (
        <p className="text-sm text-on-surface-variant">Loading announcements…</p>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Sent" value={formatNumber(data.stats.sent)} />
            <Stat label="Scheduled" value={formatNumber(data.stats.scheduled)} />
            <Stat label="Drafts" value={formatNumber(data.stats.draftCount)} />
            <Stat label="Avg open rate" value={`${data.stats.avgOpenRate}%`} />
          </section>

          <div className="surface-card divide-y divide-outline-variant/40">
            {data.items.length === 0 ? (
              <p className="p-6 text-sm text-on-surface-variant">No announcements yet.</p>
            ) : (
              data.items.map((a) => (
                <div key={a.id} className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{a.title}</p>
                    <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-xs font-bold">
                      {a.status}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-on-surface-variant">{a.body}</p>
                  <p className="mt-2 text-xs text-on-surface-variant">
                    {a.sentAt
                      ? `Sent ${relativeTime(a.sentAt)} · ${a.readCount ?? 0} reads`
                      : a.scheduledAt
                        ? `Scheduled ${relativeTime(a.scheduledAt)}`
                        : `Created ${relativeTime(a.createdAt)}`}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </CourseDetailShell>
  );
}
