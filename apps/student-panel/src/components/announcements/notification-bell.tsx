"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Megaphone, MessageCircleQuestion } from "lucide-react";
import { timeAgo } from "@/lib/format";
import {
  listAnnouncementsAction,
  type StudentAnnouncementItem,
} from "@/lib/announcement-actions";
import {
  listQnaReplyNotificationsAction,
  type QnaReplyNotification,
} from "@/lib/qna-notification-actions";
import { AnnouncementDialog } from "./announcement-dialog";

export function NotificationBell({
  initialUnreadCount = 0,
  initialQnaUnreadCount = 0,
}: {
  initialUnreadCount?: number;
  initialQnaUnreadCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const [announcementUnread, setAnnouncementUnread] = useState(initialUnreadCount);
  const [qnaUnread, setQnaUnread] = useState(initialQnaUnreadCount);
  const [announcements, setAnnouncements] = useState<StudentAnnouncementItem[]>([]);
  const [qnaItems, setQnaItems] = useState<QnaReplyNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [dialogId, setDialogId] = useState<string | null>(null);
  const [dialogAnnouncement, setDialogAnnouncement] = useState<StudentAnnouncementItem | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const totalUnread = announcementUnread + qnaUnread;

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [ann, qna] = await Promise.all([
        listAnnouncementsAction(),
        listQnaReplyNotificationsAction(),
      ]);
      setAnnouncements(ann.items);
      setAnnouncementUnread(ann.unreadCount);
      setQnaItems(qna.items);
      setQnaUnread(qna.unreadCount);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void refresh();
  }, [open, refresh]);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  function openAnnouncement(a: StudentAnnouncementItem) {
    if (!a.isRead) {
      setAnnouncementUnread((c) => Math.max(0, c - 1));
    }
    setAnnouncements((prev) => prev.filter((i) => i.id !== a.id));
    setDialogAnnouncement(a);
    setDialogId(a.id);
    setOpen(false);
  }

  const unreadAnnouncements = announcements.filter((a) => !a.isRead);

  return (
    <>
      <div className="relative" ref={panelRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-surface-container"
          aria-label={`Notifications${totalUnread ? `, ${totalUnread} unread` : ""}`}
        >
          <Bell className="h-4 w-4" />
          {totalUnread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
              {totalUnread > 9 ? "9+" : totalUnread}
            </span>
          )}
        </button>

        {open && (
          <div className="absolute right-0 top-full z-50 mt-2 w-[min(100vw-2rem,380px)] overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-xl">
            <div className="flex items-center justify-between border-b border-outline-variant/40 px-4 py-3">
              <p className="font-headline text-sm font-extrabold">Notifications</p>
              {totalUnread > 0 && (
                <span className="text-xs font-bold text-primary">{totalUnread} unread</span>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {loading && announcements.length === 0 && qnaItems.length === 0 ? (
                <p className="p-4 text-sm text-on-surface-variant">Loading…</p>
              ) : (
                <>
                  {qnaItems.length > 0 && (
                    <section>
                      <p className="flex items-center gap-1.5 px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                        <MessageCircleQuestion className="h-3 w-3" /> Q&amp;A replies
                      </p>
                      <ul className="divide-y divide-outline-variant/30">
                        {qnaItems.map((q) => (
                          <li key={q.threadId}>
                            <Link
                              href={`/learn/${q.courseId}/qna/${q.threadId}`}
                              onClick={() => setOpen(false)}
                              className="flex gap-3 bg-primary/5 px-4 py-3 hover:bg-primary/10"
                            >
                              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-primary">{q.courseTitle}</p>
                                <p className="truncate text-sm font-semibold text-on-surface">
                                  New reply on &ldquo;{q.threadTitle}&rdquo;
                                </p>
                                <p className="mt-0.5 text-xs text-on-surface-variant">
                                  {q.unreadCount > 1 ? `${q.unreadCount} new replies · ` : ""}
                                  {timeAgo(q.latestReplyAt)}
                                </p>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {unreadAnnouncements.length > 0 && (
                    <section>
                      <p className="flex items-center gap-1.5 px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                        <Megaphone className="h-3 w-3" /> Announcements
                      </p>
                      <ul className="divide-y divide-outline-variant/30">
                        {unreadAnnouncements.map((a) => (
                          <li key={a.id}>
                            <button
                              type="button"
                              onClick={() => openAnnouncement(a)}
                              className="flex w-full gap-3 bg-primary/5 px-4 py-3 text-left hover:bg-primary/10"
                            >
                              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-primary">{a.courseTitle}</p>
                                <p className="truncate text-sm font-semibold text-on-surface">{a.title}</p>
                                {a.sentAt && (
                                  <p className="mt-0.5 text-xs text-on-surface-variant">
                                    {timeAgo(a.sentAt)}
                                  </p>
                                )}
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {unreadAnnouncements.length === 0 && qnaItems.length === 0 && (
                    <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-on-surface-variant">
                      <Bell className="h-8 w-8 opacity-40" />
                      You&apos;re all caught up
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <AnnouncementDialog
        announcementId={dialogId}
        courseId={dialogAnnouncement?.courseId}
        initial={dialogAnnouncement ?? undefined}
        onClose={() => {
          setDialogId(null);
          setDialogAnnouncement(null);
        }}
      />
    </>
  );
}
