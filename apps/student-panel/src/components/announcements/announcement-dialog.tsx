"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, X } from "lucide-react";
import { timeAgo } from "@/lib/format";
import {
  getAnnouncementAction,
  markAnnouncementReadAction,
  type StudentAnnouncementDetail,
} from "@/lib/announcement-actions";

export type AnnouncementListItem = {
  id: string;
  title: string;
  body?: string;
  sentAt: string | null;
  isRead?: boolean;
  courseId?: string;
  courseTitle?: string;
};

export function AnnouncementDialog({
  announcementId,
  courseId,
  initial,
  onClose,
  onRead,
}: {
  announcementId: string | null;
  courseId?: string;
  /** Optional cached title/body while loading */
  initial?: AnnouncementListItem | null;
  onClose: () => void;
  onRead?: () => void;
}) {
  const [detail, setDetail] = useState<StudentAnnouncementDetail | null>(
    initial?.body
      ? {
          id: initial.id,
          title: initial.title,
          body: initial.body,
          sentAt: initial.sentAt,
          courseId: initial.courseId ?? courseId ?? "",
          courseTitle: initial.courseTitle ?? "",
          courseSlug: "",
          isRead: initial.isRead ?? false,
          readAt: null,
        }
      : null,
  );
  const [marked, setMarked] = useState(initial?.isRead ?? false);
  const [pending, start] = useTransition();
  const [mounted, setMounted] = useState(false);
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!announcementId) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await getAnnouncementAction(announcementId);
        if (!cancelled) {
          setDetail(data);
          setMarked(data.isRead);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [announcementId]);

  useEffect(() => {
    if (!announcementId) return;
    void markAnnouncementReadAction(announcementId, courseId).then(() => {
      setMarked(true);
      onReadRef.current?.();
    });
  }, [announcementId, courseId]);

  useEffect(() => {
    if (!announcementId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [announcementId, onClose]);

  if (!announcementId || !mounted) return null;

  const title = detail?.title ?? initial?.title ?? "Announcement";
  const body = detail?.body ?? initial?.body;
  const sentAt = detail?.sentAt ?? initial?.sentAt ?? null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal>
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative flex max-h-[min(85vh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-outline-variant/40 px-5 py-4">
          <div className="min-w-0">
            {detail?.courseTitle && (
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                {detail.courseTitle}
              </p>
            )}
            <h2 className="font-headline text-lg font-extrabold text-on-surface">{title}</h2>
            {sentAt && (
              <p className="mt-1 text-xs text-on-surface-variant">{timeAgo(sentAt)}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container-high"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {body ? (
            <div
              className="prose prose-sm max-w-none text-on-surface"
              dangerouslySetInnerHTML={{ __html: body }}
            />
          ) : (
            <p className="text-sm text-on-surface-variant">Loading…</p>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-outline-variant/40 px-5 py-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
            {marked ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Read
              </>
            ) : (
              "Opened — marking as read…"
            )}
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              start(async () => {
                if (announcementId) {
                  await markAnnouncementReadAction(announcementId, courseId);
                  setMarked(true);
                  onRead?.();
                }
                onClose();
              });
            }}
            className="soul-gradient rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
          >
            Close
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
