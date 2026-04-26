"use client";

import { useEffect, useState } from "react";
import { Bell, Search, LogOut, ChevronDown } from "lucide-react";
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
import { initials } from "@/lib/utils";
import { useRouter } from "next/router";
import { api } from "@/lib/api";

type SearchResponse = {
  students: Array<{ id: string; name: string; email: string; href: string }>;
  teachers: Array<{ id: string; name: string; email: string; href: string }>;
  courses: Array<{ id: string; title: string; href: string }>;
};

export function Topbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SearchResponse | null>(null);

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
        <Button variant="ghost" size="icon" type="button" title="Notifications">
          <Bell className="h-5 w-5" />
        </Button>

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
