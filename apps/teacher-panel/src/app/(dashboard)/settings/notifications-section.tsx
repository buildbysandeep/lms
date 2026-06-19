"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  BadgeCheck,
  BookOpen,
  DollarSign,
  Megaphone,
  MessageSquare,
  Star,
} from "lucide-react";
import { updateNotificationPrefsAction } from "./actions";

type NotifPrefs = {
  emailQna: boolean;
  emailEnrollments: boolean;
  emailReviews: boolean;
  emailPayouts: boolean;
  emailMarketing: boolean;
};

const NOTIFICATION_TYPES: Array<{
  key: keyof NotifPrefs;
  Icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}> = [
  {
    key: "emailQna",
    Icon: MessageSquare,
    title: "Q&A & discussions",
    desc: "New questions on your courses and replies to your answers.",
  },
  {
    key: "emailReviews",
    Icon: Star,
    title: "Reviews & ratings",
    desc: "When students leave reviews on your published courses.",
  },
  {
    key: "emailEnrollments",
    Icon: BookOpen,
    title: "Enrollments & course status",
    desc: "New enrollments, course approvals, and publishing updates.",
  },
  {
    key: "emailPayouts",
    Icon: DollarSign,
    title: "Earnings & payouts",
    desc: "Payout requests, revenue milestones, and payment confirmations.",
  },
  {
    key: "emailMarketing",
    Icon: Megaphone,
    title: "Platform announcements",
    desc: "News, product updates, and platform-wide broadcasts.",
  },
];

export function NotificationsSection({ prefs }: { prefs: NotifPrefs }) {
  const [values, setValues] = useState<NotifPrefs>(prefs);
  const [pending, start] = useTransition();

  function toggle(key: keyof NotifPrefs) {
    const next = { ...values, [key]: !values[key] };
    setValues(next);
    start(async () => {
      const res = await updateNotificationPrefsAction({ [key]: next[key] });
      if ("error" in res) {
        toast.error(res.error);
        setValues(values);
      } else {
        toast.success("Notification preference saved");
      }
    });
  }

  return (
    <div className="max-w-xl space-y-5">
      <header>
        <h3 className="font-headline text-xl font-extrabold">Email notifications</h3>
        <p className="text-sm text-on-surface-variant">
          Choose which events send you an email. You always receive in-app notifications.
        </p>
      </header>
      <ul className="surface-card divide-y divide-outline-variant/30">
        {NOTIFICATION_TYPES.map(({ key, Icon, title, desc }) => (
          <li key={key} className="flex items-center gap-4 p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-on-surface">{title}</p>
              <p className="mt-0.5 text-sm text-on-surface-variant">{desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={values[key]}
              disabled={pending}
              onClick={() => toggle(key)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:opacity-50 ${
                values[key] ? "bg-primary" : "bg-surface-container-high"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  values[key] ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-on-surface-variant">
        Changes take effect immediately.
      </p>
    </div>
  );
}
