"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Send, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { createAnnouncementAction } from "./actions";

export function AnnouncementComposer({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [schedule, setSchedule] = useState("");

  function submit(status: "DRAFT" | "SCHEDULED" | "SENT") {
    if (!title.trim() || !body.trim()) {
      toast.error("Title and body are required.");
      return;
    }
    if (status === "SCHEDULED" && !schedule) {
      toast.error("Pick a scheduled date & time.");
      return;
    }
    start(async () => {
      try {
        await createAnnouncementAction(courseId, {
          title: title.trim(),
          body: body.trim(),
          status,
          scheduledAt: status === "SCHEDULED" ? new Date(schedule).toISOString() : null,
        });
        setTitle("");
        setBody("");
        setSchedule("");
        toast.success(
          status === "SENT"
            ? "Announcement sent"
            : status === "SCHEDULED"
              ? "Announcement scheduled"
              : "Draft saved",
        );
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <div className="surface-card p-6">
      <h3 className="font-headline text-lg font-bold">Compose announcement</h3>
      <p className="mb-4 text-sm text-on-surface-variant">
        Send a message to all active learners in this course.
      </p>
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-on-surface-variant">Title</label>
          <input
            className="w-full rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm focus:ring-2 focus:ring-primary/40"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. New Module Released · Typography Masterclass"
            maxLength={140}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-on-surface-variant">Body</label>
          <textarea
            className="min-h-[160px] w-full rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm focus:ring-2 focus:ring-primary/40"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your announcement…"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
            Schedule (optional)
          </label>
          <input
            type="datetime-local"
            className="w-full rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm focus:ring-2 focus:ring-primary/40"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => submit("DRAFT")}
            disabled={pending}
            className="flex items-center gap-2 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-4 py-2 text-sm font-bold text-on-surface hover:bg-surface-container"
          >
            <Save className="h-4 w-4" /> Save draft
          </button>
          <button
            onClick={() => submit("SCHEDULED")}
            disabled={pending}
            className="rounded-xl bg-tertiary/10 px-4 py-2 text-sm font-bold text-tertiary hover:bg-tertiary/20"
          >
            Schedule
          </button>
          <button
            onClick={() => submit("SENT")}
            disabled={pending}
            className="soul-gradient ml-auto flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-lg shadow-primary/20"
          >
            <Send className="h-4 w-4" /> Send now
          </button>
        </div>
      </div>
    </div>
  );
}
