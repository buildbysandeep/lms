import Link from "next/link";
import { ArrowLeft, CheckCircle2, LockKeyhole, Shield } from "lucide-react";
import { apiGet } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { ReplyForm } from "./reply-form";
import { VoteButton } from "./vote-button";

export const dynamic = "force-dynamic";

type Thread = {
  id: string;
  title: string;
  body: string;
  status: "OPEN" | "ANSWERED" | "LOCKED";
  isPinned: boolean;
  views: number;
  votes: number;
  moduleHint: string | null;
  createdAt: string;
  course: { id: string; title: string; slug: string };
  author: {
    id: string;
    name: string;
    avatarUrl: string | null;
    kind: "STUDENT" | "TEACHER" | "ADMIN";
  };
  hasVoted: boolean;
  messages: Array<{
    id: string;
    body: string;
    isAccepted: boolean;
    createdAt: string;
    author: {
      id: string;
      name: string;
      avatarUrl: string | null;
      kind: "STUDENT" | "TEACHER" | "ADMIN";
    };
  }>;
};

export default async function ThreadDetailPage({
  params,
}: {
  params: Promise<{ courseId: string; threadId: string }>;
}) {
  const { courseId, threadId } = await params;
  const thread = await apiGet<Thread>(`/api/student/qna/${threadId}`);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/learn/${courseId}/qna`}
        className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Q&A
      </Link>

      <div className="surface-card p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {thread.status === "ANSWERED" && (
            <span className="chip bg-emerald-100 text-emerald-900">
              <CheckCircle2 className="h-3 w-3" /> Answered
            </span>
          )}
          {thread.status === "LOCKED" && (
            <span className="chip bg-outline-variant text-on-surface">
              <LockKeyhole className="h-3 w-3" /> Locked
            </span>
          )}
          {thread.moduleHint && (
            <span className="chip bg-primary/10 text-primary">{thread.moduleHint}</span>
          )}
          <VoteButton
            threadId={thread.id}
            courseId={courseId}
            votes={thread.votes}
            voted={thread.hasVoted}
          />
        </div>
        <h1 className="font-headline text-3xl font-extrabold">{thread.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-full bg-cover bg-center"
            style={{
              backgroundImage: thread.author.avatarUrl
                ? `url(${thread.author.avatarUrl})`
                : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(thread.author.name)}&backgroundColor=004ac6&textColor=ffffff)`,
            }}
          />
          <div>
            <p className="text-sm font-bold">
              {thread.author.name}
              {thread.author.kind !== "STUDENT" && (
                <span className="ml-2 chip bg-primary/10 text-primary">
                  <Shield className="h-3 w-3" /> {thread.author.kind.toLowerCase()}
                </span>
              )}
            </p>
            <p className="text-xs text-on-surface-variant">
              Asked {timeAgo(thread.createdAt)} · {thread.views} views
            </p>
          </div>
        </div>
        <p className="mt-4 whitespace-pre-line text-on-surface-variant">{thread.body}</p>
      </div>

      <div className="space-y-3">
        <h2 className="font-headline text-base font-bold uppercase tracking-widest text-on-surface-variant">
          {thread.messages.length} {thread.messages.length === 1 ? "reply" : "replies"}
        </h2>
        {thread.messages.length === 0 && (
          <p className="text-sm text-on-surface-variant">No replies yet. Be the first to help!</p>
        )}
        {thread.messages.map((m) => (
          <div
            key={m.id}
            className={`surface-card p-5 ${
              m.isAccepted ? "border-emerald-400 bg-emerald-50/50" : ""
            }`}
          >
            <div className="mb-3 flex items-center gap-3">
              <div
                className="h-9 w-9 rounded-full bg-cover bg-center"
                style={{
                  backgroundImage: m.author.avatarUrl
                    ? `url(${m.author.avatarUrl})`
                    : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.author.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                }}
              />
              <div>
                <p className="text-sm font-bold">
                  {m.author.name}
                  {m.author.kind !== "STUDENT" && (
                    <span className="ml-2 chip bg-primary/10 text-primary">
                      <Shield className="h-3 w-3" /> {m.author.kind.toLowerCase()}
                    </span>
                  )}
                </p>
                <p className="text-xs text-on-surface-variant">{timeAgo(m.createdAt)}</p>
              </div>
              {m.isAccepted && (
                <span className="ml-auto chip bg-emerald-500 text-white">
                  <CheckCircle2 className="h-3 w-3" /> Accepted answer
                </span>
              )}
            </div>
            <p className="whitespace-pre-line text-sm text-on-surface-variant">{m.body}</p>
          </div>
        ))}
      </div>

      {thread.status !== "LOCKED" && (
        <ReplyForm threadId={thread.id} courseId={courseId} />
      )}
    </div>
  );
}
