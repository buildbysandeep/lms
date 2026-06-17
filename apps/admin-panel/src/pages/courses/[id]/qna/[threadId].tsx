import Link from "next/link";
import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { initials, relativeTime } from "@lms/ui";
import { CourseDetailShell } from "@/components/course-detail/shell";
import { ReplyForm } from "@/components/course-detail/qna/reply-form";

type Thread = {
  thread: {
    id: string;
    title: string;
    body: string;
    status: "OPEN" | "ANSWERED" | "LOCKED";
    moduleHint: string | null;
    course: { id: string; title: string };
    author: { id: string; name: string; avatarUrl: string | null } | null;
    lastActivityAt: string;
    createdAt: string;
  };
  messages: {
    id: string;
    body: string;
    authorKind: "STUDENT" | "TEACHER" | "ADMIN";
    author: { id: string; name: string; avatarUrl: string | null } | null;
    createdAt: string;
  }[];
};

export default function CourseQnAThreadPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const threadId = typeof router.query.threadId === "string" ? router.query.threadId : undefined;

  const { data, isLoading } = useQuery<Thread>({
    queryKey: ["admin-course-qna-thread", id, threadId],
    queryFn: async () =>
      (await api.get<Thread>(`/admin/courses/${id}/qna/threads/${threadId}`)).data,
    enabled: Boolean(id && threadId),
  });

  return (
    <CourseDetailShell>
      {isLoading || !data || !id || !threadId ? (
        <p className="text-sm text-on-surface-variant">Loading thread…</p>
      ) : (
        <div className="space-y-6">
          <Link
            href={`/courses/${id}/qna`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Q&amp;A
          </Link>

          <div className="surface-card p-6">
            <div className="flex items-center gap-2">
              <span
                className={`chip ${
                  data.thread.status === "ANSWERED"
                    ? "bg-secondary/10 text-secondary"
                    : "bg-tertiary/10 text-tertiary"
                }`}
              >
                {data.thread.status.toLowerCase()}
              </span>
              {data.thread.moduleHint && (
                <span className="chip bg-primary/10 text-primary">{data.thread.moduleHint}</span>
              )}
            </div>
            <h1 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">
              {data.thread.title}
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              by {data.thread.author?.name ?? "Student"} · {relativeTime(data.thread.createdAt)}
            </p>
            <div className="mt-4 whitespace-pre-wrap text-sm text-on-surface">{data.thread.body}</div>
          </div>

          <div className="space-y-3">
            {data.messages.length > 0 && (
              <h2 className="font-headline text-sm font-bold uppercase tracking-widest text-on-surface-variant">
                {data.messages.length} {data.messages.length === 1 ? "reply" : "replies"}
              </h2>
            )}
            {data.messages.length === 0 && (
              <p className="text-sm text-on-surface-variant">No replies yet.</p>
            )}
            {data.messages.map((m) => {
              const isStaff = m.authorKind === "TEACHER" || m.authorKind === "ADMIN";
              return (
                <div
                  key={m.id}
                  className={`surface-card flex gap-4 p-4 ${
                    isStaff ? "border-l-4 border-l-primary" : ""
                  }`}
                >
                  {m.author?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.author.avatarUrl}
                      alt={m.author.name}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${
                        isStaff ? "bg-primary text-on-primary" : "bg-primary/10 text-primary"
                      }`}
                    >
                      {initials(m.author?.name ?? "?")}
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{m.author?.name ?? "Unknown"}</span>
                      {isStaff && (
                        <span className="chip bg-primary/10 text-primary">
                          {m.authorKind === "ADMIN" ? "Admin" : "Instructor"}
                        </span>
                      )}
                      <span className="text-xs text-on-surface-variant">
                        {relativeTime(m.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-on-surface">{m.body}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <ReplyForm threadId={threadId} courseId={id} threadStatus={data.thread.status} />
        </div>
      )}
    </CourseDetailShell>
  );
}
