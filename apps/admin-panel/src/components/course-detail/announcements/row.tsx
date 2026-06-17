"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Eye, Loader2, Send, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { relativeTime } from "@lms/ui";
import { api } from "@/lib/api";

const STATUS: Record<string, string> = {
  SENT: "bg-secondary/10 text-secondary",
  SCHEDULED: "bg-tertiary/10 text-tertiary",
  DRAFT: "bg-surface-container-high text-on-surface-variant",
};

type Announcement = {
  id: string;
  title: string;
  body: string;
  status: "DRAFT" | "SCHEDULED" | "SENT";
  scheduledAt: string | null;
  sentAt: string | null;
  opens: number;
  reach: number;
  readCount?: number;
  createdAt: string;
};

function AnnouncementDialog({
  announcementId,
  onClose,
}: {
  announcementId: string | null;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<{
    title: string;
    body: string;
    status: string;
    reach: number;
    readCount: number;
    activeLearners: number;
  } | null>(null);

  useEffect(() => {
    if (!announcementId) return;
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await api.get(`/admin/course-announcements/${announcementId}`);
        if (!cancelled) setDetail(data);
      } catch {
        toast.error("Could not load announcement");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [announcementId]);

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

  if (!announcementId) return null;

  const reach = detail?.reach || detail?.activeLearners || 0;
  const readCount = detail?.readCount ?? 0;
  const readPct = reach > 0 ? Math.round((readCount / reach) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative flex max-h-[min(85vh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-outline-variant/40 px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
              Announcement
            </p>
            <h2 className="font-headline text-lg font-extrabold">{detail?.title ?? "Loading…"}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-surface-container-high">
            <X className="h-5 w-5" />
          </button>
        </header>

        {detail?.status === "SENT" && (
          <div className="grid grid-cols-2 gap-3 border-b border-outline-variant/30 bg-surface-container-low px-5 py-4">
            <div className="rounded-xl bg-surface-container-lowest p-3">
              <p className="flex items-center gap-1 text-xs font-bold text-on-surface-variant">
                <Users className="h-3.5 w-3.5" /> Students read
              </p>
              <p className="mt-1 font-headline text-2xl font-extrabold text-on-surface">
                {readCount}
                <span className="text-sm font-semibold text-on-surface-variant"> / {reach}</span>
              </p>
            </div>
            <div className="rounded-xl bg-surface-container-lowest p-3">
              <p className="flex items-center gap-1 text-xs font-bold text-on-surface-variant">
                <Eye className="h-3.5 w-3.5" /> Read rate
              </p>
              <p className="mt-1 font-headline text-2xl font-extrabold text-primary">{readPct}%</p>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {detail?.body ? (
            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-on-surface">{detail.body}</div>
          ) : (
            <p className="text-sm text-on-surface-variant">Loading…</p>
          )}
        </div>
      </div>
    </div>
  );
}

function DeleteAnnouncementDialog({
  title,
  open,
  pending,
  onConfirm,
  onClose,
}: {
  title: string;
  open: boolean;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, pending, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="alertdialog" aria-modal>
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => !pending && onClose()}
      />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-2xl">
        <div className="p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-error/10">
            <AlertTriangle className="h-6 w-6 text-error" />
          </div>
          <h2 className="font-headline text-lg font-extrabold text-on-surface">Delete announcement?</h2>
          <p className="mt-2 text-sm text-on-surface-variant">
            <span className="font-semibold text-on-surface">&ldquo;{title}&rdquo;</span> will be
            permanently removed.
          </p>
        </div>
        <footer className="flex justify-end gap-2 border-t border-outline-variant/40 bg-surface-container-low px-6 py-4">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className="rounded-xl border border-outline-variant/50 px-4 py-2 text-sm font-bold hover:bg-surface-container-high disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-error px-4 py-2 text-sm font-bold text-white hover:bg-error/90 disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Delete
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

export function AnnouncementRow({ a, courseId }: { a: Announcement; courseId: string }) {
  const queryClient = useQueryClient();
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-course-announcements", courseId] });

  const sendMut = useMutation({
    mutationFn: async () => api.post(`/admin/course-announcements/${a.id}/send`),
    onSuccess: () => {
      toast.success("Sent");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const deleteMut = useMutation({
    mutationFn: async () => api.delete(`/admin/course-announcements/${a.id}`),
    onSuccess: () => {
      toast.success("Announcement deleted");
      setDeleteOpen(false);
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const pending = sendMut.isPending || deleteMut.isPending;
  const readCount = a.readCount ?? a.opens;
  const readPct = a.reach > 0 ? Math.round((readCount / a.reach) * 100) : 0;

  return (
    <>
      <li className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => setViewId(a.id)}
            className="-m-2 min-w-0 flex-1 rounded-lg p-2 text-left transition hover:bg-surface-container-low/80"
          >
            <div className="flex items-center gap-2">
              <span className={`chip ${STATUS[a.status]}`}>{a.status}</span>
              <h4 className="font-headline font-bold text-on-surface">{a.title}</h4>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{a.body}</p>
            <p className="mt-2 text-xs text-on-surface-variant">
              {a.status === "SENT" && a.sentAt &&
                `Sent ${relativeTime(a.sentAt)} · ${readCount} of ${a.reach} read (${readPct}%)`}
              {a.status === "SCHEDULED" && a.scheduledAt &&
                `Scheduled for ${new Date(a.scheduledAt).toLocaleString()}`}
              {a.status === "DRAFT" && `Drafted ${relativeTime(a.createdAt)}`}
            </p>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewId(a.id)}
              className="flex items-center gap-1 rounded-lg border border-outline-variant/50 px-3 py-1.5 text-xs font-bold hover:bg-surface-container-high"
            >
              <Eye className="h-3 w-3" /> View
            </button>
            {a.status !== "SENT" && (
              <button
                onClick={() => {
                  if (confirm("Send this announcement now?")) sendMut.mutate();
                }}
                disabled={pending}
                className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
              >
                <Send className="h-3 w-3" /> Send
              </button>
            )}
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              disabled={pending}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error-container/40 disabled:opacity-60"
              aria-label={`Delete ${a.title}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </li>

      <AnnouncementDialog announcementId={viewId} onClose={() => setViewId(null)} />
      <DeleteAnnouncementDialog
        title={a.title}
        open={deleteOpen}
        pending={deleteMut.isPending}
        onConfirm={() => deleteMut.mutate()}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  );
}
