import { apiGet } from "@/lib/api";
import { formatNumber, relativeTime } from "@lms/ui";
import { Megaphone } from "lucide-react";
import { AnnouncementComposer } from "./composer";
import { AnnouncementRow } from "./row";

export const dynamic = "force-dynamic";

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
};

type Response = {
  items: Array<Announcement & { readCount?: number }>;
  stats: {
    sent: number;
    scheduled: number;
    draftCount: number;
    avgOpenRate: number;
    activeLearners: number;
  };
};

export default async function AnnouncementsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await apiGet<Response>(`/api/teacher/courses/${id}/announcements`);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Sent" value={formatNumber(data.stats.sent)} />
        <Stat label="Scheduled" value={formatNumber(data.stats.scheduled)} />
        <Stat label="Drafts" value={formatNumber(data.stats.draftCount)} />
        <Stat label="Avg open rate" value={`${data.stats.avgOpenRate}%`} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="surface-card overflow-hidden">
          <div className="border-b border-outline-variant/40 p-4">
            <h3 className="font-headline text-lg font-bold">Announcements</h3>
            <p className="text-sm text-on-surface-variant">
              Reach {formatNumber(data.stats.activeLearners)} active learners
            </p>
          </div>
          <ul className="divide-y divide-outline-variant/40">
            {data.items.length === 0 && (
              <li className="flex flex-col items-center gap-2 py-16 text-center text-on-surface-variant">
                <Megaphone className="h-8 w-8" />
                <p className="font-semibold">No announcements yet</p>
                <p className="text-sm">Compose your first broadcast on the right.</p>
              </li>
            )}
            {data.items.map((a) => (
              <AnnouncementRow key={a.id} a={a} courseId={id} />
            ))}
          </ul>
        </div>

        <AnnouncementComposer courseId={id} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </p>
      <p className="mt-1 font-headline text-2xl font-extrabold text-on-surface">{value}</p>
    </div>
  );
}

// Export to type-narrow usage elsewhere if needed.
export type { Announcement };
