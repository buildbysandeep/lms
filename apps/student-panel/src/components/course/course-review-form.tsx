"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Clock, MessageSquare, Star } from "lucide-react";
import { toast } from "sonner";
import { relativeTime } from "@lms/ui";
import { submitReviewAction } from "@/lib/review-actions";

export type MyReview = {
  id: string;
  rating: number;
  comment: string | null;
  status?: "PENDING" | "APPROVED" | "REJECTED";
  teacherResponse?: string | null;
  respondedAt?: string | null;
  createdAt: string;
};

const STATUS_LABEL: Record<string, { text: string; className: string }> = {
  PENDING: { text: "Pending admin approval", className: "text-amber-800 bg-amber-100" },
  APPROVED: { text: "Published", className: "text-emerald-800 bg-emerald-100" },
  REJECTED: { text: "Not published", className: "text-error bg-error-container/50" },
};

export function CourseReviewForm({
  courseId,
  courseTitle,
  initialReview,
}: {
  courseId: string;
  courseTitle: string;
  initialReview: MyReview | null;
}) {
  const [review, setReview] = useState<MyReview | null>(initialReview);
  const [rating, setRating] = useState(initialReview?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(initialReview?.comment ?? "");
  const [editing, setEditing] = useState(!initialReview);
  const [pending, start] = useTransition();

  function submit() {
    if (rating < 1) {
      toast.error("Please select a star rating");
      return;
    }
    start(async () => {
      try {
        const saved = await submitReviewAction(courseId, {
          rating,
          comment: comment.trim() || undefined,
        });
        setReview({
          id: saved.id,
          rating: saved.rating,
          comment: saved.comment,
          status: saved.status ?? "PENDING",
          teacherResponse: review?.teacherResponse ?? null,
          respondedAt: review?.respondedAt ?? null,
          createdAt: new Date().toISOString(),
        });
        setEditing(false);
        toast.success(
          review
            ? "Review updated — it will be visible after admin approval"
            : "Thanks! Your review will appear after admin approval",
        );
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not submit review");
      }
    });
  }

  if (review && !editing) {
    const statusMeta = review.status ? STATUS_LABEL[review.status] : null;
    return (
      <div className="surface-card border-emerald-400/30 bg-emerald-50/40 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Your review
            </p>
            {statusMeta && (
              <span
                className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${statusMeta.className}`}
              >
                {review.status === "PENDING" && <Clock className="h-3 w-3" />}
                {statusMeta.text}
              </span>
            )}
            <div className="mt-2 flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-5 w-5 ${
                    i < review.rating ? "fill-amber-400 text-amber-400" : "text-outline-variant"
                  }`}
                />
              ))}
            </div>
            {review.comment && (
              <p className="mt-3 text-sm text-on-surface-variant">&ldquo;{review.comment}&rdquo;</p>
            )}
            {review.status === "PENDING" && (
              <p className="mt-2 text-xs text-on-surface-variant">
                Only you can see this until an admin approves it.
              </p>
            )}
            {review.teacherResponse && (
              <div className="mt-4 rounded-xl border-l-4 border-l-primary bg-primary/5 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Instructor response
                  {review.respondedAt && (
                    <span className="font-normal normal-case text-on-surface-variant">
                      · {relativeTime(review.respondedAt)}
                    </span>
                  )}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-on-surface">
                  {review.teacherResponse}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setRating(review.rating);
              setComment(review.comment ?? "");
              setEditing(true);
            }}
            className="rounded-full border border-outline-variant/50 px-4 py-2 text-xs font-bold hover:bg-surface-container-high"
          >
            Edit review
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="surface-card border-primary/20 bg-primary/5 p-6">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">Course completed</p>
      <h2 className="mt-1 font-headline text-xl font-extrabold text-on-surface">
        How was {courseTitle}?
      </h2>
      <p className="mt-1 text-sm text-on-surface-variant">
        Share your experience to help other students and give feedback to your instructor. Reviews
        are published after admin approval.
      </p>

      <div className="mt-5">
        <p className="mb-2 text-sm font-semibold text-on-surface">Your rating</p>
        <div className="flex gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const value = i + 1;
            const active = value <= (hover || rating);
            return (
              <button
                key={value}
                type="button"
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                onMouseEnter={() => setHover(value)}
                onMouseLeave={() => setHover(0)}
                onClick={() => setRating(value)}
                className="rounded-lg p-1 transition hover:scale-110"
              >
                <Star
                  className={`h-8 w-8 ${
                    active ? "fill-amber-400 text-amber-400" : "text-outline-variant"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <label className="mt-5 block space-y-2">
        <span className="text-sm font-semibold text-on-surface">
          Written review <span className="font-normal text-on-surface-variant">(optional)</span>
        </span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="What did you learn? What stood out? Would you recommend it?"
          className="w-full rounded-xl border-none bg-surface-container-highest p-4 text-sm"
        />
      </label>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending || rating < 1}
          onClick={submit}
          className="soul-gradient rounded-full px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? "Submitting…" : review ? "Update review" : "Submit review"}
        </button>
        {review && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setEditing(false)}
            className="rounded-full border border-outline-variant/50 px-5 py-2.5 text-sm font-bold hover:bg-surface-container-high"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
