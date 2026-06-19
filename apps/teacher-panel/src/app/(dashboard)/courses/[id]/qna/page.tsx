import { apiGet } from "@/lib/api";
import { initials, relativeTime } from "@lms/ui";
import Link from "next/link";
import { MessageCircle, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

type Thread = {
  id: string;
  title: string;
  preview: string;
  status: "OPEN" | "ANSWERED" | "LOCKED";
  replyCount: number;
  course: { id: string; title: string };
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

export default async function QnAPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const qs = new URLSearchParams({ courseId: id });
  if (sp.status) qs.set("status", sp.status);

  const data = await apiGet<Response>(`/api/teacher/qna/threads?${qs.toString()}`);

  return (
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
        {(["", "OPEN", "ANSWERED", "LOCKED"] as const).map((s) => (
          <Link
            key={s}
            href={`/courses/${id}/qna${s ? `?status=${s}` : ""}`}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold capitalize ${
              (sp.status ?? "") === s
                ? "border-primary bg-primary text-on-primary"
                : "border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            {s ? s.toLowerCase() : "All threads"}
          </Link>
        ))}
      </nav>

      <div className="surface-card overflow-hidden">
        <ul className="divide-y divide-outline-variant/40">
          {data.items.length === 0 && (
            <li className="flex flex-col items-center gap-2 py-16 text-center text-on-surface-variant">
              <MessageCircle className="h-8 w-8" />
              <p className="font-semibold">No questions yet</p>
              <p className="text-sm">As students post questions, they'll appear here.</p>
            </li>
          )}
          {data.items.map((t) => (
            <li key={t.id}>
              <Link
                href={`/courses/${id}/qna/${t.id}`}
                className="flex items-start gap-4 p-4 hover:bg-surface-container-low"
              >
                {t.author?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={t.author.avatarUrl}
                    alt={t.author.name}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {initials(t.author?.name ?? "?")}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`chip ${STATUS[t.status]}`}>
                      {t.status === "ANSWERED" && <CheckCircle2 className="h-3 w-3" />}
                      {t.status.toLowerCase()}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      {t.replyCount} replies
                    </span>
                    {t.moduleHint && (
                      <span className="chip bg-primary/10 text-primary">{t.moduleHint}</span>
                    )}
                  </div>
                  <h4 className="mt-1 font-headline font-bold text-on-surface">{t.title}</h4>
                  <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{t.preview}</p>
                  <p className="mt-2 text-xs text-on-surface-variant">
                    by {t.author?.name ?? "Student"} · {relativeTime(t.lastActivityAt)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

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
    <div className="surface-card p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </p>
      <p className={`mt-1 font-headline text-2xl font-extrabold ${accent ?? "text-on-surface"}`}>
        {value}
      </p>
    </div>
  );
}
