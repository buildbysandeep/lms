import Link from "next/link";
import { BookOpen, FileQuestion, Flame, Search } from "lucide-react";
import { apiGet } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { formatDate, timeAgo } from "@/lib/format";
import { TicketForm } from "./ticket-form";

export const dynamic = "force-dynamic";

type HelpHome = {
  categories: Array<{ name: string; count: number }>;
  popular: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    summary: string | null;
    views: number;
  }>;
  articles: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    summary: string | null;
    updatedAt: string;
  }>;
};

type Ticket = {
  id: string;
  subject: string;
  body: string;
  status: "OPEN" | "PENDING" | "RESOLVED" | "CLOSED";
  category: string | null;
  createdAt: string;
};

export default async function HelpCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const category = sp.category ?? "";
  const qs = new URLSearchParams();
  if (q) qs.set("q", q);
  if (category) qs.set("category", category);
  const data = await apiGet<HelpHome>(`/api/student/help${qs.toString() ? `?${qs.toString()}` : ""}`);
  const session = await getSession();

  let tickets: Ticket[] = [];
  if (session) {
    try {
      const res = await apiGet<{ tickets: Ticket[] }>("/api/student/help/tickets");
      tickets = res.tickets;
    } catch {
      tickets = [];
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-6 py-10">
      <header className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Help Center</p>
        <h1 className="mt-1 font-headline text-5xl font-extrabold">How can we help you?</h1>
        <p className="mt-3 text-lg text-on-surface-variant">
          Search our articles or reach out to our support team.
        </p>
        <form action="/help" className="mx-auto mt-6 flex max-w-xl items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search articles, guides, FAQs…"
              className="w-full rounded-full border-none bg-surface-container-highest py-4 pl-12 pr-4 text-sm shadow"
            />
          </div>
          <button className="soul-gradient rounded-full px-6 py-3 text-sm font-bold text-white">
            Search
          </button>
        </form>
      </header>

      {data.categories.length > 0 && (
        <section>
          <h2 className="font-headline text-2xl font-extrabold">Browse by category</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3 lg:grid-cols-4">
            {data.categories.map((c) => (
              <Link
                key={c.name}
                href={`/help?category=${encodeURIComponent(c.name)}`}
                className={`surface-card p-5 transition-colors hover:border-primary/40 ${category === c.name ? "border-primary bg-primary/5" : ""}`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <BookOpen className="h-5 w-5" />
                </div>
                <p className="mt-3 font-headline text-base font-extrabold">{c.name}</p>
                <p className="text-xs text-on-surface-variant">
                  {c.count} {c.count === 1 ? "article" : "articles"}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {data.popular.length > 0 && (
        <section>
          <div className="mb-4 flex items-center gap-2">
            <Flame className="h-5 w-5 text-primary" />
            <h2 className="font-headline text-2xl font-extrabold">Popular articles</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.popular.map((a) => (
              <Link
                key={a.id}
                href={`/help/articles/${a.slug}`}
                className="surface-card p-5 transition-colors hover:border-primary/40"
              >
                <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                  {a.category}
                </p>
                <h3 className="mt-1 font-headline text-base font-extrabold hover:text-primary">
                  {a.title}
                </h3>
                {a.summary && (
                  <p className="mt-2 line-clamp-2 text-sm text-on-surface-variant">{a.summary}</p>
                )}
                <p className="mt-3 text-xs text-on-surface-variant">{a.views.toLocaleString()} views</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {data.articles.length > 0 && (
        <section>
          <h2 className="font-headline text-2xl font-extrabold">
            {q ? `Results for "${q}"` : category ? `Articles in "${category}"` : "All articles"}
          </h2>
          <ul className="mt-4 divide-y divide-outline-variant/30 rounded-2xl bg-surface-container-lowest">
            {data.articles.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/help/articles/${a.slug}`}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-surface-container-high"
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                      {a.category}
                    </p>
                    <p className="mt-0.5 font-bold">{a.title}</p>
                    {a.summary && (
                      <p className="mt-1 line-clamp-1 text-xs text-on-surface-variant">
                        {a.summary}
                      </p>
                    )}
                  </div>
                  <p className="shrink-0 text-xs text-on-surface-variant">
                    Updated {formatDate(a.updatedAt)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {session ? (
        <div className="grid gap-8 md:grid-cols-[1fr_360px]">
          <TicketForm />
          <aside className="surface-card p-6">
            <div className="mb-3 flex items-center gap-2">
              <FileQuestion className="h-5 w-5 text-primary" />
              <h3 className="font-headline text-lg font-extrabold">Your tickets</h3>
            </div>
            {tickets.length === 0 ? (
              <p className="text-sm text-on-surface-variant">You have no open tickets.</p>
            ) : (
              <ul className="space-y-3">
                {tickets.slice(0, 5).map((t) => (
                  <li
                    key={t.id}
                    className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="line-clamp-1 text-sm font-bold">{t.subject}</p>
                      <span
                        className={`chip ${
                          t.status === "OPEN"
                            ? "bg-amber-100 text-amber-900"
                            : t.status === "RESOLVED"
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-on-surface-variant">{t.body}</p>
                    <p className="mt-1 text-[11px] text-on-surface-variant">
                      {timeAgo(t.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      ) : (
        <div className="surface-card flex flex-col items-center justify-between gap-4 p-6 md:flex-row">
          <div>
            <h3 className="font-headline text-lg font-extrabold">Need hands-on help?</h3>
            <p className="text-sm text-on-surface-variant">
              Sign in to submit a support ticket and track replies.
            </p>
          </div>
          <Link
            href="/login?from=/help"
            className="soul-gradient rounded-full px-5 py-2.5 text-sm font-bold text-white"
          >
            Sign in to contact support
          </Link>
        </div>
      )}
    </div>
  );
}
