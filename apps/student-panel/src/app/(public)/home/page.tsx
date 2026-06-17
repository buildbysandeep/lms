import Link from "next/link";
import { brand } from "@lms/config";
import { apiGet } from "@/lib/api";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

type MarketingApiResponse = {
  stats: {
    trustedBy: number;
    courseCount: number;
    averageRating: number;
    expertCount: number;
  };
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    iconName: string | null;
    trending?: boolean;
    courseCount: number;
  }>;
  featured: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    thumbnailUrl: string | null;
    priceCents: number;
    avgRating: number;
    totalStudents: number;
    totalHours: number;
    level: string | null;
    instructor: { name: string; avatarUrl: string | null } | null;
    category: { name: string } | null;
  }>;
  testimonials: Array<{
    id: string;
    studentName: string;
    studentAvatar: string | null;
    rating: number;
    comment: string;
    courseTitle: string;
  }>;
  instructors: Array<{
    id: string;
    slug: string;
    name: string;
    avatarUrl: string | null;
    headline: string | null;
    rating: number;
    courseCount: number;
  }>;
};

type MarketingData = {
  stats: {
    totalCourses: number;
    totalStudents: number;
    totalExperts: number;
    averageRating: number;
  };
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    iconName: string | null;
    colorHex: string;
    courseCount: number;
  }>;
  featuredCourses: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    thumbnailUrl: string | null;
    priceCents: number;
    avgRating: number;
    totalStudents: number;
    totalHours: number;
    level: string | null;
    instructor: { name: string; avatarUrl: string | null } | null;
    category: { name: string } | null;
  }>;
  testimonials: Array<{
    name: string;
    avatarUrl: string | null;
    rating: number;
    comment: string;
    courseTitle: string;
  }>;
  topInstructors: Array<{
    id: string;
    slug: string;
    name: string;
    avatarUrl: string | null;
    headline: string | null;
    rating: number;
    courseCount: number;
  }>;
};

const CATEGORY_COLORS = ["#004ac6", "#6d28d9", "#0f766e", "#c2410c", "#be123c", "#1d4ed8"];

export default async function MarketingHome() {
  let data: MarketingApiResponse | null = null;
  try {
    data = await apiGet<MarketingApiResponse>("/api/student/marketing/home");
  } catch {
    data = null;
  }
  const d: MarketingData = data
    ? {
        stats: {
          totalCourses: Number(data.stats.courseCount ?? 0),
          totalStudents: Number(data.stats.trustedBy ?? 0),
          totalExperts: Number(data.stats.expertCount ?? 0),
          averageRating: Number(data.stats.averageRating ?? 0),
        },
        categories: data.categories.map((category, index) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          iconName: category.iconName,
          colorHex: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
          courseCount: Number(category.courseCount ?? 0),
        })),
        featuredCourses: data.featured.map((course) => ({
          id: course.id,
          slug: course.slug,
          title: course.title,
          subtitle: course.subtitle,
          thumbnailUrl: course.thumbnailUrl,
          priceCents: Number(course.priceCents ?? 0),
          avgRating: Number(course.avgRating ?? 0),
          totalStudents: Number(course.totalStudents ?? 0),
          totalHours: Number(course.totalHours ?? 0),
          level: course.level,
          instructor: course.instructor,
          category: course.category ? { name: course.category.name } : null,
        })),
        testimonials: data.testimonials.map((testimonial) => ({
          name: testimonial.studentName,
          avatarUrl: testimonial.studentAvatar,
          rating: Number(testimonial.rating ?? 0),
          comment: testimonial.comment,
          courseTitle: testimonial.courseTitle,
        })),
        topInstructors: data.instructors.map((instructor) => ({
          id: instructor.id,
          slug: instructor.slug,
          name: instructor.name,
          avatarUrl: instructor.avatarUrl,
          headline: instructor.headline,
          rating: Number(instructor.rating ?? 0),
          courseCount: Number(instructor.courseCount ?? 0),
        })),
      }
    : {
        stats: { totalCourses: 0, totalStudents: 0, totalExperts: 0, averageRating: 0 },
        categories: [],
        featuredCourses: [],
        testimonials: [],
        topInstructors: [],
      };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-outline-variant/40 bg-surface-container-low">
        <div className="absolute inset-0">
          <div className="absolute left-[-10%] top-[-20%] h-[60%] w-[60%] rounded-full bg-primary/10 blur-[120px]" />
          <div className="absolute bottom-[-20%] right-[-10%] h-[55%] w-[55%] rounded-full bg-secondary-container/30 blur-[100px]" />
        </div>
        <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-20 md:grid-cols-2">
          <div className="flex flex-col justify-center">
            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Sparkles className="h-3 w-3" /> New · 2025 Catalog
            </span>
            <h1 className="font-headline text-5xl font-extrabold leading-[1.05] tracking-tight text-on-surface md:text-6xl">
              Learn without limits.<br /> Grow every day.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-on-surface-variant">
              Join {(d.stats.totalStudents || 2_000_000).toLocaleString()}+ learners mastering in-demand
              skills through expert-led courses, hands-on projects, and verifiable certificates.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/catalog"
                className="soul-gradient flex items-center gap-2 rounded-full px-6 py-3 font-headline font-bold text-white shadow-lg shadow-primary/20"
              >
                Browse courses <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/signup"
                className="rounded-full border border-outline-variant bg-surface-container-lowest px-6 py-3 font-headline font-bold text-on-surface hover:bg-surface-container-high"
              >
                Create free account
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
              {[
                { Icon: BookOpen, label: "Courses", value: d.stats.totalCourses },
                { Icon: Users, label: "Learners", value: d.stats.totalStudents },
                { Icon: GraduationCap, label: "Experts", value: d.stats.totalExperts },
                { Icon: Star, label: "Avg. Rating", value: d.stats.averageRating.toFixed(1) },
              ].map((s) => (
                <div key={s.label}>
                  <s.Icon className="mb-1 h-4 w-4 text-primary" />
                  <p className="font-headline text-2xl font-extrabold text-on-surface">
                    {typeof s.value === "number" ? s.value.toLocaleString() : s.value}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="ghost-border relative w-full max-w-md rounded-3xl bg-surface-container-lowest p-6 shadow-2xl">
              <div className="mb-4 flex items-center gap-3">
                <div className="soul-gradient h-12 w-12 rounded-xl" />
                <div>
                  <p className="font-headline text-sm font-bold">Today's Learning</p>
                  <p className="text-xs text-on-surface-variant">Pick up where you left off</p>
                </div>
              </div>
              <div className="overflow-hidden rounded-2xl bg-surface-container-low p-4">
                <div
                  className="mb-3 aspect-video rounded-xl bg-cover bg-center"
                  style={{
                    backgroundImage:
                      "url(https://images.unsplash.com/photo-1559028012-481c04fa702d?w=1280&q=80)",
                  }}
                />
                <p className="font-headline text-base font-bold text-on-surface">
                  Advanced Digital Composition
                </p>
                <p className="mb-3 text-xs text-on-surface-variant">Module 3 · Layering & Depth</p>
                <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                  <div className="h-full w-3/4 rounded-full bg-primary" />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant">
                  75% complete
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-headline text-3xl font-extrabold text-on-surface">Explore by category</h2>
            <p className="mt-1 text-on-surface-variant">Find the right path for your goals.</p>
          </div>
          <Link href="/catalog" className="text-sm font-bold text-primary hover:underline">
            See all →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {d.categories.map((c) => (
            <Link
              key={c.id}
              href={`/catalog?category=${c.slug}`}
              className="surface-card group p-5 transition-all hover:border-primary/40 hover:shadow-md"
            >
              <div
                className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold text-white"
                style={{ backgroundColor: c.colorHex ?? "#004ac6" }}
              >
                {c.name.slice(0, 1)}
              </div>
              <p className="font-headline font-bold text-on-surface group-hover:text-primary">
                {c.name}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                {c.courseCount} course{c.courseCount === 1 ? "" : "s"}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured courses */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-headline text-3xl font-extrabold text-on-surface">Featured courses</h2>
            <p className="mt-1 text-on-surface-variant">
              Hand-picked, high-impact programs from verified instructors.
            </p>
          </div>
          <Link href="/catalog" className="text-sm font-bold text-primary hover:underline">
            Browse all →
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {d.featuredCourses.map((c) => (
            <Link
              key={c.id}
              href={`/courses/${c.slug}`}
              className="surface-card group overflow-hidden transition-all hover:-translate-y-1 hover:shadow-xl"
            >
              <div
                className="aspect-video w-full bg-cover bg-center"
                style={{
                  backgroundImage: c.thumbnailUrl
                    ? `url(${c.thumbnailUrl})`
                    : "linear-gradient(135deg, #004ac6, #2563eb)",
                }}
              />
              <div className="p-5">
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-primary">
                  <span>{c.category?.name ?? "Course"}</span>
                  {c.level ? <span className="text-on-surface-variant">· {c.level}</span> : null}
                </div>
                <h3 className="font-headline text-lg font-extrabold leading-tight text-on-surface group-hover:text-primary">
                  {c.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">
                  {c.subtitle ?? "A hands-on course designed to level you up."}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="text-sm font-bold">{c.avgRating.toFixed(1)}</span>
                    <span className="text-xs text-on-surface-variant">
                      ({c.totalStudents.toLocaleString()})
                    </span>
                  </div>
                  <p className="font-headline text-lg font-extrabold text-on-surface">
                    {c.priceCents === 0 ? "Free" : `₹${(c.priceCents / 100).toLocaleString("en-IN")}`}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Instructors */}
      {d.topInstructors.length > 0 && (
        <section className="border-t border-outline-variant/40 bg-surface-container-low">
          <div className="mx-auto max-w-7xl px-6 py-16">
            <h2 className="mb-8 font-headline text-3xl font-extrabold text-on-surface">
              Learn from the best
            </h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {d.topInstructors.slice(0, 4).map((t) => (
                <Link
                  key={t.id}
                  href={`/instructors/${t.slug}`}
                  className="surface-card p-6 text-center transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div
                    className="mx-auto mb-3 h-20 w-20 rounded-full bg-cover bg-center"
                    style={{
                      backgroundImage: t.avatarUrl
                        ? `url(${t.avatarUrl})`
                        : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(t.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                    }}
                  />
                  <p className="font-headline text-lg font-extrabold">{t.name}</p>
                  <p className="text-sm text-on-surface-variant">{t.headline ?? "Expert Instructor"}</p>
                  <div className="mt-2 flex items-center justify-center gap-3 text-xs font-bold">
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {t.rating.toFixed(1)}
                    </span>
                    <span>{t.courseCount.toLocaleString()} courses</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {d.testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-16">
          <h2 className="mb-8 font-headline text-3xl font-extrabold text-on-surface">
            Loved by learners
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {d.testimonials.slice(0, 3).map((t, i) => (
              <div key={i} className="surface-card p-6">
                <div className="mb-3 flex items-center gap-2 text-amber-400">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mb-5 text-sm leading-relaxed text-on-surface-variant">“{t.comment}”</p>
                <div className="flex items-center gap-3">
                  <div
                    className="h-10 w-10 rounded-full bg-cover bg-center"
                    style={{
                      backgroundImage: t.avatarUrl
                        ? `url(${t.avatarUrl})`
                        : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(t.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                    }}
                  />
                  <div>
                    <p className="text-sm font-bold text-on-surface">{t.name}</p>
                    <p className="text-xs text-on-surface-variant">{t.courseTitle}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="soul-gradient relative overflow-hidden rounded-[2rem] px-8 py-16 text-center text-white md:px-16">
          <TrendingUp className="mx-auto mb-4 h-10 w-10" />
          <h2 className="font-headline text-4xl font-extrabold md:text-5xl">Start learning today</h2>
          <p className="mx-auto mt-4 max-w-2xl text-white/85">
            Create a free {brand.displayName} account and get instant access to our community, free
            courses, and learning paths.
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 font-headline font-bold text-primary shadow-xl hover:bg-white/90"
          >
            Get started free <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
