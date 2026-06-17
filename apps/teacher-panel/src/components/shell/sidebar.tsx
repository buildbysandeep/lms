"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  DollarSign,
  LayoutDashboard,
  Plus,
  Settings,
  UserCircle,
} from "lucide-react";
import { brand } from "@lms/config";
import { cn } from "@lms/ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/courses", label: "My Courses", Icon: BookOpen },
  { href: "/earnings", label: "Earnings", Icon: DollarSign },
  { href: "/profile", label: "Profile", Icon: UserCircle },
  { href: "/settings", label: "Settings", Icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-outline-variant/40 bg-surface-container-low p-4">
      <div className="mb-8 flex items-start gap-3 px-2 pt-2">
        <img
          src={brand.logos.markSm}
          alt=""
          width={36}
          height={36}
          className="h-9 w-9 shrink-0 rounded-xl"
        />
        <div>
          <h1 className="font-headline text-xl font-extrabold tracking-tight text-on-surface">
            {brand.panels.teacher.tagline}
          </h1>
          <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
            {brand.panels.teacher.productLabel}
          </p>
        </div>
      </div>
      <nav className="flex-1 space-y-1">
        {NAV.map(({ href, label, Icon }) => {
          const active =
            href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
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
      <div className="mt-auto pt-6">
        <Link
          href="/courses/new"
          className="soul-gradient flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20"
        >
          <Plus className="h-4 w-4" />
          Create New Course
        </Link>
      </div>
    </aside>
  );
}
