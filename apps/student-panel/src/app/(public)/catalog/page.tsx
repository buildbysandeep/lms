import Link from "next/link";
import { Star, Search } from "lucide-react";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

type CatalogResp = {
  items: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    thumbnailUrl: string | null;
    priceCents: number;
    avgRating: number;
    totalReviews: number;
    totalStudents: number;
    totalHours: number;
    level: string | null;
    language: string | null;
    isBestseller: boolean;
    instructor: { id: string; slug: string; name: string; avatarUrl: string | null };
    category: { name: string; slug: string } | null;
    inWishlist: boolean;
    isEnrolled: boolean;
  }>;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

type Category = { id: string; name: string; slug: string; courseCount: number };

const SORTS = [
  { id: "featured", label: "Most Popular" },
  { id: "newest", label: "Newest" },
  { id: "rating", label: "Top Rated" },
  { id: "price_asc", label: "Price: Low to High" },
  { id: "price_desc", label: "Price: High to Low" },
];

const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string | string[];
    level?: string | string[];
    sort?: string;
    page?: string;
    price?: string;
  }>;
}) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  const cat = params.category ? (Array.isArray(params.category) ? params.category : [params.category]) : [];
  cat.forEach((c) => qs.append("category", c));
  const lvl = params.level ? (Array.isArray(params.level) ? params.level : [params.level]) : [];
  lvl.forEach((l) => qs.append("level", l));
  if (params.sort) qs.set("sort", params.sort);
  if (params.page) qs.set("page", params.page);
  if (params.price === "free") qs.set("priceMax", "0");
  if (params.price === "paid") qs.set("priceMin", "1");

  const [data, cats] = await Promise.all([
    apiGet<CatalogResp>(`/api/student/catalog/courses?${qs.toString()}`).catch(
      () => ({ items: [], page: 1, pageSize: 12, total: 0, totalPages: 0 }),
    ),
    apiGet<{ categories: Category[] }>("/api/student/catalog/categories").catch(() => ({
      categories: [],
    })),
  ]);

  const currentCategories = new Set(cat);
  const currentLevels = new Set(lvl);

  function linkWith(next: Record<string, string | string[] | undefined>) {
    const p = new URLSearchParams();
    if (params.q) p.set("q", params.q);
    cat.forEach((c) => p.append("category", c));
    lvl.forEach((l) => p.append("level", l));
    if (params.sort) p.set("sort", params.sort);
    if (params.price) p.set("price", params.price);
    Object.entries(next).forEach(([k, v]) => {
      p.delete(k);
      if (Array.isArray(v)) v.forEach((vv) => p.append(k, vv));
      else if (v != null) p.set(k, v);
    });
    return `/catalog?${p.toString()}`;
  }

  function toggle(key: "category" | "level", value: string) {
    const current = key === "category" ? cat : lvl;
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    return linkWith({ [key]: next, page: "1" });
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8">
        <h1 className="font-headline text-4xl font-extrabold tracking-tight">Course catalog</h1>
        <p className="mt-1 text-on-surface-variant">
          Browse {data.total.toLocaleString()} courses across {cats.categories.length} categories.
        </p>
      </div>

      <form action="/catalog" method="get" className="mb-6 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search by title, topic, or instructor…"
            className="w-full rounded-full border-none bg-surface-container-highest py-3 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/40"
          />
        </div>
        {cat.map((c) => (
          <input key={`c-${c}`} type="hidden" name="category" value={c} />
        ))}
        {lvl.map((l) => (
          <input key={`l-${l}`} type="hidden" name="level" value={l} />
        ))}
        <button className="soul-gradient rounded-full px-6 py-3 text-sm font-bold text-white">
          Search
        </button>
      </form>

      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <aside className="space-y-6 text-sm">
          <div>
            <h3 className="mb-2 font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              Category
            </h3>
            <div className="space-y-1">
              {cats.categories.map((c) => (
                <Link
                  key={c.id}
                  href={toggle("category", c.slug)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                    currentCategories.has(c.slug)
                      ? "bg-primary/10 font-bold text-primary"
                      : "hover:bg-surface-container-high"
                  }`}
                >
                  <span>{c.name}</span>
                  <span className="text-xs text-on-surface-variant">{c.courseCount}</span>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              Level
            </h3>
            <div className="space-y-1">
              {LEVELS.map((l) => (
                <Link
                  key={l}
                  href={toggle("level", l)}
                  className={`flex items-center rounded-lg px-3 py-2 text-sm ${
                    currentLevels.has(l)
                      ? "bg-primary/10 font-bold text-primary"
                      : "hover:bg-surface-container-high"
                  }`}
                >
                  {l.charAt(0) + l.slice(1).toLowerCase()}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              Price
            </h3>
            <div className="space-y-1">
              {[
                { id: undefined, label: "All" },
                { id: "free", label: "Free" },
                { id: "paid", label: "Paid" },
              ].map((p) => (
                <Link
                  key={p.label}
                  href={linkWith({ price: p.id, page: "1" })}
                  className={`flex items-center rounded-lg px-3 py-2 text-sm ${
                    (params.price ?? undefined) === p.id
                      ? "bg-primary/10 font-bold text-primary"
                      : "hover:bg-surface-container-high"
                  }`}
                >
                  {p.label}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-on-surface-variant">
              Showing {data.items.length} of {data.total.toLocaleString()}
            </p>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-on-surface-variant">Sort by:</span>
              {SORTS.map((s) => (
                <Link
                  key={s.id}
                  href={linkWith({ sort: s.id, page: "1" })}
                  className={`rounded-full px-3 py-1 font-semibold ${
                    (params.sort ?? "featured") === s.id
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>

          {data.items.length === 0 ? (
            <div className="surface-card p-12 text-center">
              <p className="font-headline text-lg font-bold">No courses found</p>
              <p className="mt-1 text-sm text-on-surface-variant">Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((c) => (
                <Link
                  key={c.id}
                  href={`/courses/${c.slug}`}
                  className="surface-card group overflow-hidden transition-all hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative">
                    <div
                      className="aspect-video w-full bg-cover bg-center"
                      style={{
                        backgroundImage: c.thumbnailUrl
                          ? `url(${c.thumbnailUrl})`
                          : "linear-gradient(135deg, #004ac6, #2563eb)",
                      }}
                    />
                    {c.isBestseller && (
                      <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-950">
                        Bestseller
                      </span>
                    )}
                    {c.isEnrolled && (
                      <span className="absolute right-3 top-3 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">
                        Enrolled
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-primary">
                      <span>{c.category?.name ?? "Course"}</span>
                      {c.level ? (
                        <span className="text-on-surface-variant">· {c.level}</span>
                      ) : null}
                    </div>
                    <h3 className="font-headline text-base font-extrabold leading-tight text-on-surface group-hover:text-primary">
                      {c.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">
                      {c.subtitle ?? ""}
                    </p>
                    <p className="mt-3 text-xs text-on-surface-variant">
                      By {c.instructor.name}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {c.avgRating.toFixed(1)}{" "}
                        <span className="font-normal text-on-surface-variant">
                          ({c.totalReviews})
                        </span>
                      </div>
                      <p className="font-headline text-base font-extrabold">
                        {c.priceCents === 0 ? "Free" : `₹${(c.priceCents / 100).toLocaleString("en-IN")}`}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: data.totalPages }).map((_, i) => {
                const p = i + 1;
                return (
                  <Link
                    key={p}
                    href={linkWith({ page: String(p) })}
                    className={`h-9 w-9 rounded-full text-sm font-bold ${
                      data.page === p
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
                    } flex items-center justify-center`}
                  >
                    {p}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
