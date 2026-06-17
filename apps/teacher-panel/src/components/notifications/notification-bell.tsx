"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  MessageCircleQuestion,
  Shield,
  Star,
  Wallet,
} from "lucide-react";
import { timeAgo } from "@/lib/format";
import {
  listNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
  type TeacherNotificationItem,
} from "@/lib/notification-actions";

function NotificationIcon({ kind }: { kind: string }) {
  if (kind.startsWith("QNA_")) return <MessageCircleQuestion className="h-4 w-4 shrink-0 text-primary" />;
  if (kind.includes("REVIEW")) return <Star className="h-4 w-4 shrink-0 text-primary" />;
  if (kind === "NEW_ENROLLMENT") return <GraduationCap className="h-4 w-4 shrink-0 text-primary" />;
  if (kind.startsWith("PAYOUT_")) return <Wallet className="h-4 w-4 shrink-0 text-primary" />;
  if (kind.startsWith("COURSE_")) return <BookOpen className="h-4 w-4 shrink-0 text-primary" />;
  if (kind.startsWith("VERIFICATION_")) return <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />;
  return <Shield className="h-4 w-4 shrink-0 text-primary" />;
}

export function NotificationBell({ initialUnreadCount = 0 }: { initialUnreadCount?: number }) {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [items, setItems] = useState<TeacherNotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listNotificationsAction();
      setItems(data.items);
      setUnreadCount(data.unreadCount);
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

  async function onItemClick(item: TeacherNotificationItem) {
    if (!item.isRead) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      void markNotificationReadAction(item.id);
    }
    setOpen(false);
  }

  async function markAllRead() {
    await markAllNotificationsReadAction();
    setUnreadCount(0);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  const unreadItems = items.filter((n) => !n.isRead);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-surface-container"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(100vw-2rem,400px)] overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-xl">
          <div className="flex items-center justify-between border-b border-outline-variant/40 px-4 py-3">
            <p className="font-headline text-sm font-extrabold">Notifications</p>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <>
                  <span className="text-xs font-bold text-primary">{unreadCount} unread</span>
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    className="text-xs font-semibold text-on-surface-variant hover:text-primary"
                  >
                    Mark all read
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="p-4 text-sm text-on-surface-variant">Loading…</p>
            ) : unreadItems.length > 0 ? (
              <ul className="divide-y divide-outline-variant/30">
                {unreadItems.map((item) => {
                  const inner = (
                    <>
                      <NotificationIcon kind={item.kind} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-on-surface">{item.title}</p>
                        {item.body && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-on-surface-variant">
                            {item.body}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-on-surface-variant">
                          {timeAgo(item.createdAt)}
                        </p>
                      </div>
                    </>
                  );
                  return (
                    <li key={item.id}>
                      {item.href ? (
                        <Link
                          href={item.href}
                          onClick={() => void onItemClick(item)}
                          className="flex gap-3 bg-primary/5 px-4 py-3 hover:bg-primary/10"
                        >
                          {inner}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void onItemClick(item)}
                          className="flex w-full gap-3 bg-primary/5 px-4 py-3 text-left hover:bg-primary/10"
                        >
                          {inner}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-on-surface-variant">
                <Bell className="h-8 w-8 opacity-40" />
                You&apos;re all caught up
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
