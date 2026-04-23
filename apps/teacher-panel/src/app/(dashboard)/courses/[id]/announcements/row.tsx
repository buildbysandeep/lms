"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { relativeTime } from "@lms/ui";
import { deleteAnnouncementAction, sendAnnouncementAction } from "./actions";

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
  createdAt: string;
};

export function AnnouncementRow({ a, courseId }: { a: Announcement; courseId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function send() {
    if (!confirm("Send this announcement now?")) return;
    start(async () => {
      try {
        await sendAnnouncementAction(a.id, courseId);
        toast.success("Sent");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function remove() {
    if (!confirm("Delete announcement?")) return;
    start(async () => {
      try {
        await deleteAnnouncementAction(a.id, courseId);
        toast.success("Deleted");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <li className="space-y-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`chip ${STATUS[a.status]}`}>{a.status}</span>
            <h4 className="font-headline font-bold text-on-surface">{a.title}</h4>
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{a.body}</p>
          <p className="mt-2 text-xs text-on-surface-variant">
            {a.status === "SENT" && a.sentAt && `Sent ${relativeTime(a.sentAt)} · Reach ${a.reach} · Opens ${a.opens}`}
            {a.status === "SCHEDULED" && a.scheduledAt &&
              `Scheduled for ${new Date(a.scheduledAt).toLocaleString()}`}
            {a.status === "DRAFT" && `Drafted ${relativeTime(a.createdAt)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {a.status !== "SENT" && (
            <button
              onClick={send}
              disabled={pending}
              className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
            >
              <Send className="h-3 w-3" /> Send
            </button>
          )}
          <button
            onClick={remove}
            disabled={pending}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </li>
  );
}
