import Link from "next/link";
import { ArrowLeft, CheckCircle2, LockKeyhole, MessageCircleQuestion, ThumbsUp, Pin } from "lucide-react";
import { apiGet } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { NewThreadDialog } from "./new-thread-dialog";

export const dynamic = "force-dynamic";

type Thread = {
  id: string;
  title: string;
  body: string;
  status: "OPEN" | "ANSWERED" | "LOCKED";
  isPinned: boolean;
  views: number;
  votes: number;
  replies: number;
  moduleHint: string | null;
  lastActivityAt: string;
  createdAt: string;
  authorName: string;
  authorAvatar: string | null;
  authorKind: "STUDENT" | "TEACHER" | "ADMIN";
  hasVoted: boolean;
};

type ListResp = {
  items: Thread[];
  stats: { total: number; open: number; answered: number; locked: number };
  page: number;
  totalPages: number;
};

export default async function QnAPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ sort?: string; status?: string; q?: string; page?: string }>;
}) {
  const { courseId } = await params;
  const sp = await searchParams;
  const qs = new URLSearchParams();
  if (sp.sort) qs.set("sort", sp.sort);
  if (sp.status) qs.set("status", sp.status);
  if (sp.q) qs.set("q", sp.q);
  if (sp.page) qs.set("page", sp.page);

  const data = await apiGet<ListResp>(
    `/api/student/qna/course/${courseId}?${qs.toString()}`,
  );

  const SORTS = [
    { id: undefined, label: "Recent" },
    { id: "popular", label: "Popular" },
    { id: "unanswered", label: "Unanswered" },
  ];
  const STATUSES = [
    { id: undefined, label: `All (${data.stats.total})` },
    { id: "OPEN", label: `Open (${data.stats.open})` },
    { id: "ANSWERED", label: `Answered (${data.stats.answered})` },
    { id: "LOCKED", label: `Locked (${data.stats.locked})` },
  ];

  return (
    <div className="space-y-6">
      <Link
        href={`/learn/${courseId}`}
        className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to course
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Q&A</p>
          <h1 className="font-headline text-3xl font-extrabold">Course discussions</h1>
          <p className="mt-1 text-on-surface-variant">
            Ask questions, help peers, and get answers from your instructor.
          </p>
        </div>
        <NewThreadDialog courseId={courseId} />
      </div>

      <form action={`/learn/${courseId}/qna`} className="flex flex-wrap items-center gap-2">
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search questions…"
          className="flex-1 min-w-[240px] rounded-full border-none bg-surface-container-highest px-4 py-2 text-sm"
        />
        {sp.sort ? <input type="hidden" name="sort" value={sp.sort} /> : null}
        {sp.status ? <input type="hidden" name="status" value={sp.status} /> : null}
        <button className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-on-primary">
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {SORTS.map((s) => {
          const p = new URLSearchParams(qs);
          if (s.id) p.set("sort", s.id);
          else p.delete("sort");
          return (
            <Link
              key={s.label}
              href={`/learn/${courseId}/qna?${p.toString()}`}
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                (sp.sort ?? undefined) === s.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high hover:bg-surface-container-highest"
              }`}
            >
              {s.label}
            </Link>
          );
        })}
        <span className="mx-1 h-4 w-px bg-outline-variant" />
        {STATUSES.map((s) => {
          const p = new URLSearchParams(qs);
          if (s.id) p.set("status", s.id);
          else p.delete("status");
          return (
            <Link
              key={s.label}
              href={`/learn/${courseId}/qna?${p.toString()}`}
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                (sp.status ?? undefined) === s.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high hover:bg-surface-container-highest"
              }`}
            >
              {s.label}
            </Link>
          );
        })}
      </div>

      {data.items.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <MessageCircleQuestion className="mx-auto h-10 w-10 text-primary" />
          <h3 className="mt-3 font-headline text-lg font-extrabold">No questions yet</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            Start the conversation — ask a question to the community.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {data.items.map((t) => (
            <li key={t.id} className="surface-card p-5 hover:border-primary/40 transition-colors">
              <Link href={`/learn/${courseId}/qna/${t.id}`} className="block">
                <div className="flex items-start gap-4">
                  <div
                    className="h-10 w-10 shrink-0 rounded-full bg-cover bg-center"
                    style={{
                      backgroundImage: t.authorAvatar
                        ? `url(${t.authorAvatar})`
                        : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(t.authorName)}&backgroundColor=004ac6&textColor=ffffff)`,
                    }}
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {t.isPinned && (
                        <span className="chip bg-amber-100 text-amber-900">
                          <Pin className="h-3 w-3" /> Pinned
                        </span>
                      )}
                      {t.status === "ANSWERED" && (
                        <span className="chip bg-emerald-100 text-emerald-900">
                          <CheckCircle2 className="h-3 w-3" /> Answered
                        </span>
                      )}
                      {t.status === "LOCKED" && (
                        <span className="chip bg-outline-variant text-on-surface">
                          <LockKeyhole className="h-3 w-3" /> Locked
                        </span>
                      )}
                      {t.moduleHint && (
                        <span className="chip bg-primary/10 text-primary">{t.moduleHint}</span>
                      )}
                    </div>
                    <h3 className="mt-1 font-headline text-lg font-extrabold hover:text-primary">
                      {t.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{t.body}</p>
                    <p className="mt-2 flex items-center gap-3 text-xs text-on-surface-variant">
                      <span>
                        by <strong>{t.authorName}</strong>
                      </span>
                      <span>·</span>
                      <span>{timeAgo(t.createdAt)}</span>
                      <span>·</span>
                      <span>{t.replies} replies</span>
                      <span>·</span>
                      <span>{t.views} views</span>
                    </p>
                  </div>
                  <div
                    className={`flex shrink-0 flex-col items-center rounded-xl px-3 py-2 ${
                      t.hasVoted
                        ? "bg-primary/10 text-primary"
                        : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    <span className="text-sm font-bold">{t.votes}</span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {data.page > 1 && (
            <Link
              href={`/learn/${courseId}/qna?${(() => { const p = new URLSearchParams(qs); p.set("page", String(data.page - 1)); return p.toString(); })()}`}
              className="rounded-full bg-surface-container-high px-4 py-2 text-sm font-bold hover:bg-surface-container-highest"
            >
              ← Previous
            </Link>
          )}
          <span className="text-sm text-on-surface-variant">
            Page {data.page} of {data.totalPages}
          </span>
          {data.page < data.totalPages && (
            <Link
              href={`/learn/${courseId}/qna?${(() => { const p = new URLSearchParams(qs); p.set("page", String(data.page + 1)); return p.toString(); })()}`}
              className="rounded-full bg-surface-container-high px-4 py-2 text-sm font-bold hover:bg-surface-container-highest"
            >
              Next →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
