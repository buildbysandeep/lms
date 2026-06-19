import Link from "next/link";
import { useRouter } from "next/router";
import { brand } from "@lms/config";
import {
  LayoutDashboard,
  BarChart3,
  GraduationCap,
  Users,
  ShieldCheck,
  BookOpen,
  FolderTree,
  Megaphone,
  Wallet,
  FileClock,
  Settings,
  Key,
  LifeBuoy,
  Mail,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_SECTIONS: Array<{
  label: string;
  items: Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    label: "OVERVIEW",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/reports", label: "Platform Reports", icon: BarChart3 },
    ],
  },
  {
    label: "PEOPLE",
    items: [
      { to: "/students", label: "Students", icon: GraduationCap },
      { to: "/teachers", label: "Teachers", icon: Users },
    ],
  },
  {
    label: "CONTENT",
    items: [
      { to: "/approvals", label: "Course Approvals", icon: ShieldCheck },
      { to: "/courses", label: "Courses", icon: BookOpen },
      { to: "/categories", label: "Categories", icon: FolderTree },
      { to: "/marketing", label: "Marketing", icon: Megaphone },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { to: "/payouts", label: "Payouts", icon: Wallet },
      { to: "/announcements", label: "Announcements", icon: Megaphone },
      { to: "/emails", label: "Email Broadcast", icon: Mail },
      { to: "/audit", label: "Audit Logs", icon: FileClock },
    ],
  },
  {
    label: "PLATFORM",
    items: [
      { to: "/roles", label: "Roles & Permissions", icon: Key },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function Sidebar() {
  const router = useRouter();

  return (
    <aside className="hidden w-72 shrink-0 flex-col border-r border-outline-variant/40 bg-surface-container-lowest lg:flex">
      <div className="flex items-center gap-3 px-6 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg soul-gradient text-white shadow-soft">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <p className="font-headline text-sm font-extrabold tracking-tight text-on-surface">
            {brand.legalName}
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">
            {brand.panels.admin.productLabel}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-4 scrollbar-thin">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70">
              {section.label}
            </p>
            {section.items.map((item) => (
              <Link
                key={item.to}
                href={item.to}
                className={
                  cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    (item.to === "/dashboard" ? router.pathname === item.to : router.pathname.startsWith(item.to))
                      ? "bg-primary-fixed text-on-primary-fixed-variant"
                      : "text-on-surface-variant hover:bg-surface-container-low",
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                <span className="flex-1">{item.label}</span>
                <ChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60" />
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-outline-variant/40 p-4">
        <a
          href="mailto:support@excilling.com"
          className="flex items-center gap-3 rounded-lg bg-surface-container-low px-3 py-2 text-sm text-on-surface-variant transition-colors hover:bg-surface-container"
        >
          <LifeBuoy className="h-4 w-4 text-primary" />
          <div className="flex-1">
            <p className="text-xs font-bold">Need help?</p>
            <p className="text-[11px] text-on-surface-variant/80">Contact support</p>
          </div>
        </a>
      </div>
    </aside>
  );
}
