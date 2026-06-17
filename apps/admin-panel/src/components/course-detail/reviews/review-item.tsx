"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Star, ThumbsUp, X } from "lucide-react";
import { initials, relativeTime } from "@lms/ui";
import { Button } from "@lms/ui";
import { api } from "@/lib/api";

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

const STATUS_CHIP: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  APPROVED: "bg-secondary/10 text-secondary",
  REJECTED: "bg-error-container/60 text-on-error-container",
};

export function ReviewItem({ r, courseId }: { r: Review; courseId: string }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(r.teacherResponse ?? "");

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-course-reviews", courseId] });

  const respond = useMutation({
    mutationFn: async (text: string) =>
      api.post(`/admin/reviews/${r.id}/respond`, { body: text }),
    onSuccess: () => {
      toast.success("Response saved");
      setEditing(false);
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const clearResp = useMutation({
    mutationFn: async () => api.delete(`/admin/reviews/${r.id}/respond`),
    onSuccess: () => {
      toast.success("Response removed");
      setBody("");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const moderate = useMutation({
    mutationFn: async (status: "APPROVED" | "REJECTED") =>
      api.patch(`/admin/reviews/${r.id}/status`, { status }),
    onSuccess: (_, status) => {
      toast.success(status === "APPROVED" ? "Review approved" : "Review rejected");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const pending = respond.isPending || clearResp.isPending || moderate.isPending;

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
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-on-surface">{r.student.name}</p>
            <span className="text-xs text-on-surface-variant">{r.student.progress}% complete</span>
            {r.status && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_CHIP[r.status]}`}>
                {r.status === "PENDING" ? "Awaiting approval" : r.status.toLowerCase()}
              </span>
            )}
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
            <span className="text-xs text-on-surface-variant">{relativeTime(r.createdAt)}</span>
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
                onClick={() => {
                  if (confirm("Remove your response?")) clearResp.mutate();
                }}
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
          {(editing || !r.teacherResponse) && (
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
                  onClick={() => {
                    if (!body.trim()) {
                      toast.error("Write a response first.");
                      return;
                    }
                    respond.mutate(body.trim());
                  }}
                  disabled={pending}
                  className="soul-gradient ml-auto rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  {editing ? "Save response" : "Respond"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {r.status === "PENDING" && (
        <div className="mt-4 flex gap-2 border-t border-outline-variant/30 pt-4">
          <Button
            size="sm"
            onClick={() => moderate.mutate("APPROVED")}
            disabled={pending}
          >
            <Check className="mr-1 h-4 w-4" /> Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => moderate.mutate("REJECTED")}
            disabled={pending}
          >
            <X className="mr-1 h-4 w-4" /> Reject
          </Button>
        </div>
      )}
    </div>
  );
}
