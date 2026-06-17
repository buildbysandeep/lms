import Link from "next/link";
import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { api } from "@/lib/api";
import { initials, relativeTime } from "@lms/ui";
import { CourseDetailShell } from "@/components/course-detail/shell";

type Thread = {
  id: string;
  title: string;
  preview: string;
  status: "OPEN" | "ANSWERED" | "LOCKED";
  replyCount: number;
  moduleHint: string | null;
  author: { id: string; name: string; avatarUrl: string | null } | null;
  lastActivityAt: string;
  createdAt: string;
};

type Response = {
  items: Thread[];
  stats: { unanswered: number; answered: number; total: number };
};

const STATUS: Record<string, string> = {
  OPEN: "bg-tertiary/10 text-tertiary",
  ANSWERED: "bg-secondary/10 text-secondary",
  LOCKED: "bg-surface-container-high text-on-surface-variant",
};

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="surface-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p className={`mt-2 font-headline text-2xl font-extrabold ${accent ?? ""}`}>{value}</p>
    </div>
  );
}

export default function CourseQnAPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const statusFilter = typeof router.query.status === "string" ? router.query.status : "";

  const qs = statusFilter ? `?status=${statusFilter}` : "";
  const { data, isLoading } = useQuery<Response>({
    queryKey: ["admin-course-qna", id, statusFilter],
    queryFn: async () => (await api.get<Response>(`/admin/courses/${id}/qna${qs}`)).data,
    enabled: Boolean(id),
  });

  return (
    <CourseDetailShell>
      {isLoading || !data || !id ? (
        <p className="text-sm text-on-surface-variant">Loading Q&A…</p>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-3 gap-4">
            <Stat label="Total threads" value={data.stats.total.toString()} />
            <Stat
              label="Awaiting reply"
              value={data.stats.unanswered.toString()}
              accent="text-tertiary"
            />
            <Stat label="Answered" value={data.stats.answered.toString()} accent="text-secondary" />
          </section>

          <nav className="flex items-center gap-2">
            {(["", "OPEN", "ANSWERED"] as const).map((s) => (
              <Link
                key={s || "all"}
                href={s ? `/courses/${id}/qna?status=${s}` : `/courses/${id}/qna`}
                className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                  statusFilter === s
                    ? "bg-primary text-on-primary"
                    : "border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container-high"
                }`}
              >
                {s === "" ? "All" : s === "OPEN" ? "Open" : "Answered"}
              </Link>
            ))}
          </nav>

          <div className="space-y-3">
            {data.items.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No threads yet.</p>
            ) : (
              data.items.map((t) => (
                <Link
                  key={t.id}
                  href={`/courses/${id}/qna/${t.id}`}
                  className="surface-card flex items-start gap-4 p-5 transition hover:bg-surface-container-low/50"
                >
                  {t.author?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.author.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {initials(t.author?.name ?? "?")}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{t.title}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS[t.status]}`}
                      >
                        {t.status}
                      </span>
                      {t.moduleHint && (
                        <span className="chip bg-primary/10 text-primary">{t.moduleHint}</span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{t.preview}</p>
                    <p className="mt-2 flex items-center gap-3 text-xs text-on-surface-variant">
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-3 w-3" /> {t.replyCount} replies
                      </span>
                      <span>{relativeTime(t.lastActivityAt)}</span>
                      {t.status === "ANSWERED" && (
                        <span className="flex items-center gap-1 text-secondary">
                          <CheckCircle2 className="h-3 w-3" /> Answered
                        </span>
                      )}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </CourseDetailShell>
  );
}
