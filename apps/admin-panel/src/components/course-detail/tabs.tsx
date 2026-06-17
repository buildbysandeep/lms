import Link from "next/link";
import { useRouter } from "next/router";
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
  { slug: "", label: "Details", Icon: Settings2 },
  { slug: "curriculum", label: "Curriculum", Icon: Layers },
  { slug: "students", label: "Students", Icon: Users },
  { slug: "analytics", label: "Analytics", Icon: BarChart3 },
  { slug: "announcements", label: "Announcements", Icon: Megaphone },
  { slug: "qna", label: "Q&A", Icon: MessageCircle },
  { slug: "reviews", label: "Reviews", Icon: Star },
];

export function CourseDetailTabs({ courseId }: { courseId: string }) {
  const router = useRouter();
  const base = `/courses/${courseId}`;
  const path = router.asPath.split("?")[0];

  return (
    <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-1">
      {TABS.map(({ slug, label, Icon }) => {
        const href = slug ? `${base}/${slug}` : base;
        const active = slug ? path.startsWith(href) : path === base || path === `${base}/`;
        return (
          <Link
            key={slug || "details"}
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
