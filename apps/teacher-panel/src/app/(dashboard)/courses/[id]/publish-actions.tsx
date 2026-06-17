"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle, Loader2, Rocket, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  fetchReadinessAction,
  publishCourseAction,
  requestCourseDeletionAction,
  type ReadinessItem,
} from "../actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

/**
 * Publish flow with verification gating + readiness checklist.
 *  - VERIFIED instructors can publish directly (once the checklist passes).
 *  - Unverified instructors' "Publish" submits the course for admin review.
 *  - A live checklist shows exactly what's missing before going live.
 */
type Readiness = { ready: boolean; items: ReadinessItem[] };

export function CoursePublishActions({
  courseId,
  status,
  isVerified,
  deletionRequestedAt,
  initialReadiness,
}: {
  courseId: string;
  status: string;
  isVerified: boolean;
  deletionRequestedAt?: string | null;
  initialReadiness?: Readiness | null;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const [items, setItems] = useState<ReadinessItem[]>(initialReadiness?.items ?? []);
  const [ready, setReady] = useState(initialReadiness?.ready ?? false);
  const [loadingChecklist, setLoadingChecklist] = useState(!initialReadiness);
  const [confirmKind, setConfirmKind] = useState<null | "publish" | "delete">(null);

  const isLive = status === "PUBLISHED";
  const inReview = status === "PENDING_REVIEW";
  const isArchived = status === "ARCHIVED";
  const deletionPending = Boolean(deletionRequestedAt);

  // Re-sync from server-provided readiness whenever it changes (router.refresh()
  // re-runs the layout and passes fresh data after a details/curriculum edit).
  useEffect(() => {
    if (initialReadiness) {
      setItems(initialReadiness.items);
      setReady(initialReadiness.ready);
      setLoadingChecklist(false);
    }
  }, [initialReadiness]);

  const refreshChecklist = useCallback(() => {
    fetchReadinessAction(courseId)
      .then((r) => {
        setItems(r.items);
        setReady(r.ready);
      })
      .catch(() => {})
      .finally(() => setLoadingChecklist(false));
  }, [courseId]);

  // Initial fetch (if no server snapshot) + live refresh when the tab/window
  // regains focus, so edits made elsewhere reflect without a manual reload.
  useEffect(() => {
    if (!initialReadiness) refreshChecklist();
    const onFocus = () => refreshChecklist();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, status]);

  function doPublish() {
    setConfirmKind(null);
    start(async () => {
      try {
        const res = await publishCourseAction(courseId);
        if (res?.requiresReview) {
          toast.success("Submitted for review — an admin will approve it shortly");
        } else {
          toast.success("Course published");
        }
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function doRequestDeletion() {
    setConfirmKind(null);
    start(async () => {
      try {
        await requestCourseDeletionAction(courseId);
        toast.success("Deletion request sent — an admin will review it");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  const publishLabel = isLive
    ? "Published"
    : isVerified
      ? "Publish"
      : inReview
        ? "In review"
        : "Submit for review";

  return (
    <div className="flex flex-col items-stretch gap-3 md:items-end">
      <div className="flex flex-wrap items-center gap-2">
        {!loadingChecklist && !ready && !isLive && (
          <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-700">
            {items.filter((i) => !i.passed).length} item(s) left
          </span>
        )}
        <button
          onClick={() => setConfirmKind("publish")}
          disabled={pending || isLive || inReview || isArchived || (!ready && !loadingChecklist)}
          className="soul-gradient flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-lg shadow-primary/20 disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isVerified ? (
            <Rocket className="h-4 w-4" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {publishLabel}
        </button>
        <button
          onClick={() => setConfirmKind("delete")}
          disabled={pending || deletionPending || isArchived}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-error-container/60 text-error hover:bg-error-container/30 disabled:opacity-50"
          title={
            isArchived
              ? "Course archived by admin"
              : deletionPending
                ? "Deletion pending admin review"
                : "Request course deletion"
          }
          aria-label={
            isArchived
              ? "Course archived by admin"
              : deletionPending
                ? "Deletion pending admin review"
                : "Request course deletion"
          }
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {isArchived && (
        <p className="text-xs font-semibold text-on-surface-variant md:text-right">
          This course has been archived by an admin and is no longer visible to students.
        </p>
      )}

      {deletionPending && !isArchived && (
        <p className="text-xs font-semibold text-error md:text-right">
          Deletion requested — waiting for admin approval
        </p>
      )}

      {/* Readiness checklist */}
      {!isLive && (
        <div className="w-full rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3 md:w-72">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Publish checklist
          </p>
          {loadingChecklist ? (
            <p className="text-xs text-on-surface-variant">Checking…</p>
          ) : (
            <ul className="space-y-1.5">
              {items.map((i) => (
                <li key={i.key} className="flex items-center gap-2 text-xs">
                  {i.passed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" />
                  )}
                  <span className={i.passed ? "text-on-surface-variant line-through" : "text-on-surface"}>
                    {i.label}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {!isVerified && (
            <p className="mt-2 border-t border-outline-variant/40 pt-2 text-[11px] text-on-surface-variant">
              Your instructor account is pending verification, so publishing sends the course to an
              admin for review.
            </p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmKind === "publish"}
        title={isVerified ? "Publish course?" : "Submit for review?"}
        message={
          isVerified
            ? "Students will be able to enroll immediately."
            : "Your course will be sent to an admin for approval before going live."
        }
        confirmLabel={isVerified ? "Publish" : "Submit"}
        busy={pending}
        onConfirm={doPublish}
        onCancel={() => setConfirmKind(null)}
      />
      <ConfirmDialog
        open={confirmKind === "delete"}
        title="Request course deletion?"
        message="An admin will review your request. If approved, the course will be archived and hidden from new students. Your content stays in the system if it's already enrolled by students."
        confirmLabel="Send request"
        destructive
        busy={pending}
        onConfirm={doRequestDeletion}
        onCancel={() => setConfirmKind(null)}
      />
    </div>
  );
}
