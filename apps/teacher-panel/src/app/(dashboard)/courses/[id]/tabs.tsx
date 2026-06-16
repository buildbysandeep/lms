"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Layers,
  Megaphone,
  MessageCircle,
  Settings2,
  Star,
  Users,
} from "lucide-react";

const TABS = [
  { slug: "details", label: "Details", Icon: Settings2 },
  { slug: "curriculum", label: "Curriculum", Icon: Layers },
  { slug: "students", label: "Students", Icon: Users },
  { slug: "analytics", label: "Analytics", Icon: BarChart3 },
  { slug: "announcements", label: "Announcements", Icon: Megaphone },
  { slug: "qna", label: "Q&A", Icon: MessageCircle },
  { slug: "reviews", label: "Reviews", Icon: Star },
];

export function CourseTabs({ courseId }: { courseId: string }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-1">
      {TABS.map(({ slug, label, Icon }) => {
        const href = `/courses/${courseId}/${slug}`;
        const active = pathname.startsWith(href);
        return (
          <Link
            key={slug}
            href={href}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              active
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
