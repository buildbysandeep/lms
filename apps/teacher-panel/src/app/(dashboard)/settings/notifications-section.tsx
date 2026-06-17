import {
  BadgeCheck,
  BookOpen,
  DollarSign,
  MessageSquare,
  Star,
} from "lucide-react";

const NOTIFICATION_TYPES = [
  {
    Icon: MessageSquare,
    title: "Q&A & discussions",
    desc: "New questions on your courses and replies to your answers.",
  },
  {
    Icon: Star,
    title: "Reviews & ratings",
    desc: "When students leave reviews on your published courses.",
  },
  {
    Icon: BookOpen,
    title: "Enrollments & course status",
    desc: "New enrollments, course approvals, and publishing updates.",
  },
  {
    Icon: DollarSign,
    title: "Earnings & payouts",
    desc: "Payout requests, revenue milestones, and payment confirmations.",
  },
  {
    Icon: BadgeCheck,
    title: "Account & verification",
    desc: "Profile verification, moderation actions, and platform announcements.",
  },
];

export function NotificationsSection() {
  return (
    <div className="max-w-xl space-y-5">
      <header>
        <h3 className="font-headline text-xl font-extrabold">In-app notifications</h3>
        <p className="text-sm text-on-surface-variant">
          You receive these alerts in the notification bell. Email delivery for instructor
          notifications is coming soon.
        </p>
      </header>
      <ul className="surface-card divide-y divide-outline-variant/30">
        {NOTIFICATION_TYPES.map(({ Icon, title, desc }) => (
          <li key={title} className="flex gap-4 p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-on-surface">{title}</p>
              <p className="mt-1 text-sm text-on-surface-variant">{desc}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
