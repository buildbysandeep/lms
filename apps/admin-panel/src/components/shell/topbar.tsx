"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  GraduationCap,
  LogOut,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  Wallet,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@lms/ui";
import { initials, relativeTime } from "@/lib/utils";
import { useRouter } from "next/router";
import { api } from "@/lib/api";

type SearchResponse = {
  students: Array<{ id: string; name: string; email: string; href: string }>;
  teachers: Array<{ id: string; name: string; email: string; href: string }>;
  courses: Array<{ id: string; title: string; href: string }>;
};

type AdminNotificationItem = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  isRead: boolean;
  createdAt: string;
};

function NotificationIcon({ kind }: { kind: string }) {
  if (kind.includes("REVIEW")) return <Star className="h-4 w-4 shrink-0 text-primary" />;
  if (kind === "NEW_ENROLLMENT") return <GraduationCap className="h-4 w-4 shrink-0 text-primary" />;
  if (kind.startsWith("PAYOUT_")) return <Wallet className="h-4 w-4 shrink-0 text-primary" />;
  if (kind.startsWith("COURSE_")) return <BookOpen className="h-4 w-4 shrink-0 text-primary" />;
  if (kind === "TEACHER_APPLICATION") return <Users className="h-4 w-4 shrink-0 text-primary" />;
  if (kind === "COURSE_DELETION_REQUEST") return <Trash2 className="h-4 w-4 shrink-0 text-primary" />;
  if (kind === "SUPPORT_TICKET") return <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />;
  return <Bell className="h-4 w-4 shrink-0 text-primary" />;
}

export function Topbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loadingBell, setLoadingBell] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const refreshBell = useCallback(async () => {
    setLoadingBell(true);
    try {
      const [{ data: list }, { data: count }] = await Promise.all([
        api.get<{ items: AdminNotificationItem[]; unreadCount: number }>("/admin/notifications", {
          params: { limit: 20 },
        }),
        api.get<{ unreadCount: number }>("/admin/notifications/unread-count"),
      ]);
      setItems(list.items);
      setUnread(count.unreadCount);
    } catch {
      /* best-effort */
    } finally {
      setLoadingBell(false);
    }
  }, []);

  useEffect(() => {
    void refreshBell();
    const interval = setInterval(() => void refreshBell(), 60_000);
    return () => clearInterval(interval);
  }, [refreshBell]);

  useEffect(() => {
    if (bellOpen) void refreshBell();
  }, [bellOpen, refreshBell]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    }
    if (bellOpen) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [bellOpen]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(() => {
      void api
        .get<SearchResponse>("/admin/search", { params: { q: q.trim() } })
        .then(({ data }) => {
          setResults(data);
          setOpen(true);
        })
        .catch(() => setResults(null));
    }, 280);
    return () => clearTimeout(t);
  }, [q]);

  async function onNotificationClick(item: AdminNotificationItem) {
    if (!item.isRead) {
      setUnread((c) => Math.max(0, c - 1));
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      void api.post(`/admin/notifications/${item.id}/read`).catch(() => {});
    }
    setBellOpen(false);
    if (item.href) void router.push(item.href);
  }

  async function markAllRead() {
    await api.post("/admin/notifications/mark-all-read");
    setUnread(0);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  const unreadItems = items.filter((n) => !n.isRead);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-outline-variant/40 bg-surface-container-lowest/90 px-6 backdrop-blur">
      <div className="relative flex max-w-lg flex-1 flex-col">
        <div className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3">
          <Search className="h-4 w-4 shrink-0 text-on-surface-variant" />
          <input
            className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-on-surface-variant/60"
            placeholder="Search students, teachers, courses..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => q.trim().length >= 2 && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
          <kbd className="kbd hidden sm:inline-flex">⌘K</kbd>
        </div>
        {open && results && (results.students.length > 0 || results.teachers.length > 0 || results.courses.length > 0) && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-80 overflow-auto rounded-lg border border-outline-variant/50 bg-surface-container-lowest py-2 shadow-lg">
            {results.students.length > 0 && (
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                Students
              </p>
            )}
            {results.students.map((s) => (
              <button
                key={s.id}
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-container-high"
                onMouseDown={() => void router.push(s.href)}
              >
                <span className="font-semibold">{s.name}</span>
                <span className="block text-xs text-on-surface-variant">{s.email}</span>
              </button>
            ))}
            {results.teachers.length > 0 && (
              <p className="mt-2 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                Teachers
              </p>
            )}
            {results.teachers.map((t) => (
              <button
                key={t.id}
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-container-high"
                onMouseDown={() => void router.push(t.href)}
              >
                <span className="font-semibold">{t.name}</span>
                <span className="block text-xs text-on-surface-variant">{t.email}</span>
              </button>
            ))}
            {results.courses.length > 0 && (
              <p className="mt-2 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                Courses
              </p>
            )}
            {results.courses.map((c) => (
              <button
                key={c.id}
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-container-high"
                onMouseDown={() => void router.push(c.href)}
              >
                {c.title}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div ref={bellRef} className="relative">
          <Button
            variant="ghost"
            size="icon"
            type="button"
            title="Notifications"
            onClick={() => setBellOpen((o) => !o)}
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[9px] font-bold text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Button>
          {bellOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container-lowest shadow-xl">
              <div className="flex items-center justify-between border-b border-outline-variant/40 px-4 py-3">
                <span className="font-headline text-sm font-bold">Notifications</span>
                <div className="flex items-center gap-2">
                  {unread > 0 && (
                    <>
                      <span className="text-xs font-bold text-primary">{unread} unread</span>
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        className="text-xs font-semibold text-on-surface-variant hover:text-primary"
                      >
                        Mark all read
                      </button>
                    </>
                  )}
                </div>
              </div>
              {loadingBell && items.length === 0 ? (
                <p className="p-4 text-sm text-on-surface-variant">Loading…</p>
              ) : unreadItems.length > 0 ? (
                <ul className="divide-y divide-outline-variant/30 max-h-72 overflow-y-auto">
                  {unreadItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void onNotificationClick(item)}
                        className="flex w-full items-start gap-3 bg-primary/5 px-4 py-3 text-left hover:bg-primary/10"
                      >
                        <NotificationIcon kind={item.kind} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-on-surface">{item.title}</p>
                          {item.body && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-on-surface-variant">
                              {item.body}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-on-surface-variant">
                            {relativeTime(item.createdAt)}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center gap-2 py-8 text-center text-on-surface-variant">
                  <Bell className="h-6 w-6 opacity-40" />
                  <p className="text-sm">You&apos;re all caught up</p>
                </div>
              )}
            </div>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-surface-container-low">
              <Avatar>
                {user?.avatarUrl ? <AvatarImage src={user.avatarUrl} /> : null}
                <AvatarFallback>{initials(user?.name ?? "A")}</AvatarFallback>
              </Avatar>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold text-on-surface">{user?.name}</p>
                <p className="text-xs text-on-surface-variant">{user?.role?.name ?? "Administrator"}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-on-surface-variant" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator className="mx-1 my-1 h-px bg-outline-variant/40" />
            <DropdownMenuItem onSelect={() => router.push("/settings")}>Platform Settings</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/audit")}>View Audit Logs</DropdownMenuItem>
            <DropdownMenuSeparator className="mx-1 my-1 h-px bg-outline-variant/40" />
            <DropdownMenuItem
              onSelect={() => {
                void logout().then(() => router.push("/login"));
              }}
              className="text-error"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
