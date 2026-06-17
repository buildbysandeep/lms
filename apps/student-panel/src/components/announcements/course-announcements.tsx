"use client";

import { useState } from "react";
import { Megaphone } from "lucide-react";
import { timeAgo } from "@/lib/format";
import { AnnouncementDialog, type AnnouncementListItem } from "./announcement-dialog";

export function CourseAnnouncements({
  courseId,
  announcements,
}: {
  courseId: string;
  announcements: AnnouncementListItem[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState(() => new Set(announcements.filter((a) => a.isRead).map((a) => a.id)));

  const unread = announcements.filter((a) => !readIds.has(a.id)).length;
  const selected = announcements.find((a) => a.id === openId) ?? null;

  function handleRead(id: string) {
    setReadIds((prev) => new Set(prev).add(id));
  }

  if (announcements.length === 0) return null;

  return (
    <>
      <div className="surface-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-headline text-base font-extrabold">Announcements</h3>
          <div className="flex items-center gap-2">
            {unread > 0 && (
              <span className="rounded-full bg-error/15 px-2 py-0.5 text-[10px] font-bold text-error">
                {unread} new
              </span>
            )}
            <Megaphone className="h-4 w-4 text-primary" />
          </div>
        </div>
        <ul className="space-y-2">
          {announcements.map((a) => {
            const isUnread = !readIds.has(a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(a.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition hover:border-primary/30 hover:bg-surface-container-low ${
                    isUnread
                      ? "border-primary/25 bg-primary/5"
                      : "border-outline-variant/35 bg-surface-container-lowest"
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      isUnread ? "bg-primary" : "bg-outline-variant/50"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${isUnread ? "text-on-surface" : "text-on-surface-variant"}`}>
                      {a.title}
                    </p>
                    {a.sentAt && (
                      <p className="mt-0.5 text-xs text-on-surface-variant">{timeAgo(a.sentAt)}</p>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <AnnouncementDialog
        announcementId={openId}
        courseId={courseId}
        initial={selected}
        onClose={() => setOpenId(null)}
        onRead={() => openId && handleRead(openId)}
      />
    </>
  );
}
