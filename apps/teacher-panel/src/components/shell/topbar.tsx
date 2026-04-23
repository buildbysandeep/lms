"use client";

import { Bell, LogOut, Search } from "lucide-react";
import Link from "next/link";
import { initials } from "@lms/ui";

type User = { name: string; email: string; avatarUrl: string | null };

export function Topbar({ user }: { user: User }) {
  async function doLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-outline-variant/40 bg-surface-container-lowest/80 px-8 backdrop-blur-xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
        <input
          type="text"
          placeholder="Search courses or students..."
          className="w-72 rounded-full border-none bg-surface-container-highest py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary/40"
        />
      </div>
      <div className="flex items-center gap-4">
        <button className="relative flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-surface-container">
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-error" />
        </button>
        <Link
          href="/profile"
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
