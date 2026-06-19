"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { initials } from "@lms/ui";
import { NotificationBell } from "@/components/notifications/notification-bell";

type User = { name: string; email: string; avatarUrl: string | null };

type CourseResult = { id: string; title: string; status: string };

export function Topbar({
  user,
  initialUnreadCount = 0,
}: {
  user: User;
  initialUnreadCount?: number;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<CourseResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      setSearchOpen(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/courses/search?q=${encodeURIComponent(q.trim())}`);
        if (!res.ok) return;
        const data = (await res.json()) as { items: CourseResult[] };
        setResults(data.items ?? []);
        setSearchOpen(true);
      } catch {
        setResults([]);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function doLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-outline-variant/40 bg-surface-container-lowest/80 px-8 backdrop-blur-xl">
      <div ref={searchRef} className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length > 0 && setSearchOpen(true)}
          placeholder="Search courses…"
          className="w-72 rounded-full border-none bg-surface-container-highest py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary/40"
        />
        {searchOpen && results.length > 0 && (
          <div className="absolute left-0 top-full z-50 mt-1 w-80 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container-lowest shadow-lg">
            {results.map((c) => (
              <button
                key={c.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm hover:bg-surface-container-low"
                onMouseDown={() => {
                  setSearchOpen(false);
                  setQ("");
                  void router.push(`/courses/${c.id}`);
                }}
              >
                <span className="truncate font-semibold text-on-surface">{c.title}</span>
                <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  {c.status.toLowerCase()}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-4">
        <NotificationBell initialUnreadCount={initialUnreadCount} />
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
