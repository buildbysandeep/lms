"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  Heart,
  Award,
  Receipt,
  HelpCircle,
  Settings,
  GraduationCap,
} from "lucide-react";
import { cn } from "@lms/ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/my-courses", label: "My Courses", Icon: BookOpen },
  { href: "/catalog", label: "Browse", Icon: Compass },
  { href: "/wishlist", label: "Wishlist", Icon: Heart },
  { href: "/certificates", label: "Certificates", Icon: Award },
  { href: "/purchases", label: "Purchases", Icon: Receipt },
];

const FOOTER_NAV = [
  { href: "/help", label: "Help", Icon: HelpCircle },
  { href: "/settings", label: "Settings", Icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col border-r border-outline-variant/40 bg-surface-container-low p-4 md:flex">
      <Link href="/dashboard" className="mb-8 flex items-center gap-3 px-2 pt-2">
        <div className="soul-gradient flex h-9 w-9 items-center justify-center rounded-xl">
          <GraduationCap className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="font-headline text-xl font-extrabold tracking-tight text-on-surface">
            Excelling
          </h1>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
            Learner Portal
          </p>
        </div>
      </Link>
      <nav className="flex-1 space-y-1">
        {NAV.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors",
                active
                  ? "bg-primary/10 font-bold text-primary"
                  : "text-on-surface-variant hover:bg-surface-container-high",
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="font-headline tracking-tight">{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-1 border-t border-outline-variant/40 pt-4">
        {FOOTER_NAV.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors",
                active
                  ? "bg-primary/10 font-bold text-primary"
                  : "text-on-surface-variant hover:bg-surface-container-high",
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="font-headline tracking-tight">{label}</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
