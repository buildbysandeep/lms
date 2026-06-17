"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Star, ThumbsUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { initials, relativeTime } from "@lms/ui";
import { clearResponseAction, respondAction } from "./actions";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  status?: "PENDING" | "APPROVED" | "REJECTED";
  teacherResponse: string | null;
  respondedAt: string | null;
  helpfulCount: number;
  createdAt: string;
  student: {
    id: string;
    name: string;
    avatarUrl: string | null;
    enrolledAt?: string;
    progress: number;
  };
};

export function ReviewItem({ r, courseId }: { r: Review; courseId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(r.teacherResponse ?? "");

  function submit() {
    if (!body.trim()) {
      toast.error("Write a response first.");
      return;
    }
    start(async () => {
      try {
        await respondAction(r.id, courseId, body.trim());
        toast.success("Response saved");
        setEditing(false);
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }
  function clearResp() {
    if (!confirm("Remove your response?")) return;
    start(async () => {
      try {
        await clearResponseAction(r.id, courseId);
        toast.success("Response removed");
        setBody("");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <div className="surface-card p-6">
      <header className="flex items-start gap-4">
        {r.student.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={r.student.avatarUrl}
            alt={r.student.name}
            className="h-10 w-10 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
            {initials(r.student.name)}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-on-surface">{r.student.name}</p>
            <span className="text-xs text-on-surface-variant">
              {r.student.progress}% complete
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-3.5 w-3.5 ${
                    n <= r.rating ? "fill-tertiary text-tertiary" : "text-outline-variant"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-on-surface-variant">
              {relativeTime(r.createdAt)}
            </span>
            {r.status && r.status !== "APPROVED" && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                {r.status === "PENDING" ? "Awaiting admin approval" : "Not published"}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs text-on-surface-variant">
          <ThumbsUp className="h-3 w-3" /> {r.helpfulCount}
        </div>
      </header>

      {r.comment && (
        <p className="mt-3 whitespace-pre-wrap text-sm text-on-surface">{r.comment}</p>
      )}

      {r.teacherResponse && !editing ? (
        <div className="mt-4 rounded-xl border-l-4 border-l-primary bg-primary/5 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Instructor response · {r.respondedAt && relativeTime(r.respondedAt)}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setEditing(true)}
                className="rounded-lg px-2 py-1 text-xs font-bold text-primary hover:bg-primary/10"
              >
                Edit
              </button>
              <button
                onClick={clearResp}
                disabled={pending}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-on-surface">{r.teacherResponse}</p>
        </div>
      ) : (
        <div className="mt-4">
          {editing || !r.teacherResponse ? (
            <div className="space-y-2">
              <textarea
                className="min-h-[100px] w-full rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm focus:ring-2 focus:ring-primary/40"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a thoughtful response…"
              />
              <div className="flex items-center gap-2">
                {editing && (
                  <button
                    onClick={() => {
                      setEditing(false);
                      setBody(r.teacherResponse ?? "");
                    }}
                    className="rounded-xl border border-outline-variant/50 px-4 py-2 text-xs font-bold text-on-surface-variant"
                  >
                    Cancel
                  </button>
                )}
                <button
                  onClick={submit}
                  disabled={pending}
                  className="soul-gradient ml-auto rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  {editing ? "Save response" : "Respond"}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
