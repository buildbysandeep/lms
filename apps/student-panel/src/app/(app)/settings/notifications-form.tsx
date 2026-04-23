"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { updateNotificationsAction } from "./actions";

type Notifications = {
  marketingEmails: boolean;
  productUpdates: boolean;
  weeklyDigest: boolean;
  pushAnnouncements: boolean;
};

const OPTIONS: Array<{ key: keyof Notifications; title: string; desc: string }> = [
  {
    key: "marketingEmails",
    title: "Promotional emails",
    desc: "Deals, course launches, and curated picks.",
  },
  {
    key: "productUpdates",
    title: "Product updates",
    desc: "Get notified about new features and improvements.",
  },
  {
    key: "weeklyDigest",
    title: "Weekly digest",
    desc: "A weekly roundup of your progress, streaks, and recommendations.",
  },
  {
    key: "pushAnnouncements",
    title: "Announcement alerts",
    desc: "Instructor announcements and important course updates.",
  },
];

export function NotificationsForm({ notifications }: { notifications: Notifications }) {
  const [pending, start] = useTransition();

  return (
    <form
      action={(fd) =>
        start(async () => {
          const res = await updateNotificationsAction(fd);
          if ("error" in res) toast.error(res.error);
          else toast.success("Notifications saved");
        })
      }
      className="space-y-5"
    >
      <ul className="space-y-3">
        {OPTIONS.map((opt) => (
          <li
            key={opt.key}
            className="flex items-start justify-between gap-4 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5"
          >
            <div>
              <p className="font-headline text-base font-bold">{opt.title}</p>
              <p className="mt-0.5 text-sm text-on-surface-variant">{opt.desc}</p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                name={opt.key}
                defaultChecked={notifications[opt.key]}
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full bg-outline-variant/50 peer-checked:bg-primary transition-colors" />
              <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </label>
          </li>
        ))}
      </ul>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="soul-gradient inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {pending ? "Saving…" : "Save preferences"}
        </button>
      </div>
    </form>
  );
}
