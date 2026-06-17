"use client";

import { Flame, LogOut, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { initials } from "@lms/ui";
import { NotificationBell } from "@/components/announcements/notification-bell";

type User = { name: string; email: string; avatarUrl: string | null };
type Stats = { streakDays: number; totalXP: number };

export function Topbar({
  user,
  stats,
  unreadAnnouncements = 0,
  initialQnaUnreadCount = 0,
}: {
  user: User;
  stats?: Stats;
  unreadAnnouncements?: number;
  initialQnaUnreadCount?: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  async function doLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  function onSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/catalog?q=${encodeURIComponent(q)}`);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-outline-variant/40 bg-surface-container-lowest/80 px-6 backdrop-blur-xl md:px-8">
      <form onSubmit={onSearch} className="relative hidden md:block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search courses, topics, instructors…"
          className="w-80 rounded-full border-none bg-surface-container-highest py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary/40"
        />
      </form>
      <div className="flex items-center gap-3">
        {stats ? (
          <div className="hidden items-center gap-4 rounded-full bg-surface-container-high px-4 py-1.5 text-xs font-bold md:flex">
            <span className="flex items-center gap-1.5 text-amber-600">
              <Flame className="h-3.5 w-3.5" /> {stats.streakDays}d streak
            </span>
            <span className="h-3 w-px bg-outline-variant" />
            <span className="text-primary">{stats.totalXP.toLocaleString()} XP</span>
          </div>
        ) : null}
        <NotificationBell
          initialUnreadCount={unreadAnnouncements}
          initialQnaUnreadCount={initialQnaUnreadCount}
        />
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-full bg-surface-container-high px-3 py-1.5 text-sm hover:bg-surface-container"
        >
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-8 w-8 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
              {initials(user.name)}
            </div>
          )}
          <div className="hidden leading-tight md:block">
            <p className="text-xs font-semibold text-on-surface">{user.name}</p>
            <p className="text-[11px] text-on-surface-variant">{user.email}</p>
          </div>
        </Link>
        <button
          onClick={doLogout}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
