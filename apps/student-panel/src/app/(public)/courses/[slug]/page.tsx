import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  Heart,
  PlayCircle,
  Star,
  Users,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { EnrollButton } from "./enroll-button";
import { WishlistButton } from "./wishlist-button";
import { formatCurrency, formatDate } from "@/lib/format";
import { notFound } from "next/navigation";
import { PublicCurriculum } from "./public-curriculum";
import { ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

type CourseDetail = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  priceCents: number;
  level: string | null;
  language: string | null;
  totalHours: number;
  totalStudents: number;
  totalModules: number;
  avgRating: number;
  totalReviews: number;
  isBestseller: boolean;
  publishedAt: string | null;
  category: { name: string; slug: string } | null;
  instructor: {
    id: string;
    slug: string | null;
    profilePublic: boolean;
    name: string;
    avatarUrl: string | null;
    bio: string | null;
    headline: string | null;
    rating: number;
  };
  curriculum: Array<{
    id: string;
    title: string;
    durationMins: number;
    lessons: Array<{
      id: string;
      title: string;
      lessonType: string;
      durationMins: number;
      isPreview: boolean;
      previewHlsUrl?: string | null;
      previewVideoUrl?: string | null;
      previewPosterUrl?: string | null;
      previewDescription?: string | null;
      previewBody?: string | null;
      previewInstructions?: string | null;
    }>;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string | null;
    teacherResponse: string | null;
    respondedAt: string | null;
    createdAt: string;
    studentName: string;
    studentAvatar: string | null;
  }>;
  inWishlist: boolean;
  isEnrolled: boolean;
};

type CourseMeta = {
  title: string;
  subtitle: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  instructor: { name: string };
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const c = await apiGet<CourseMeta>(`/api/student/catalog/courses/${slug}`);
    const description =
      c.subtitle ||
      (c.description ? c.description.slice(0, 160) : `Learn ${c.title} with ${c.instructor.name}.`);
    return {
      title: c.title,
      description,
      alternates: { canonical: `/courses/${slug}` },
      openGraph: {
        title: c.title,
        description,
        type: "website",
        url: `/courses/${slug}`,
        images: c.thumbnailUrl ? [{ url: c.thumbnailUrl }] : undefined,
      },
      twitter: {
        card: c.thumbnailUrl ? "summary_large_image" : "summary",
        title: c.title,
        description,
        images: c.thumbnailUrl ? [c.thumbnailUrl] : undefined,
      },
    };
  } catch {
    return { title: "Course" };
  }
}

export default async function CourseDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let data: CourseDetail;
  try {
    data = await apiGet<CourseDetail>(`/api/student/catalog/courses/${slug}`);
  } catch {
    notFound();
  }

  const session = await getSession();
  const c = data!;

  const totalLessons = c.curriculum.reduce((sum, m) => sum + m.lessons.length, 0);

  return (
    <>
      <section className="border-b border-outline-variant/40 bg-surface-container-low">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1fr_380px]">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
              <Link href={`/catalog?category=${c.category?.slug ?? ""}`} className="hover:underline">
                {c.category?.name ?? "Course"}
              </Link>
              {c.level ? <span className="text-on-surface-variant">· {c.level}</span> : null}
              {c.isBestseller && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] text-amber-950">
                  Bestseller
                </span>
              )}
            </div>
            <h1 className="font-headline text-4xl font-extrabold leading-tight tracking-tight text-on-surface md:text-5xl">
              {c.title}
            </h1>
            {c.subtitle && (
              <p className="mt-3 text-lg text-on-surface-variant">{c.subtitle}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
              <span className="flex items-center gap-1.5 font-bold">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {c.avgRating.toFixed(1)}
                <span className="font-normal text-on-surface-variant">
                  ({c.totalReviews.toLocaleString()} reviews)
                </span>
              </span>
              <span className="flex items-center gap-1.5 text-on-surface-variant">
                <Users className="h-4 w-4" /> {c.totalStudents.toLocaleString()} students
              </span>
              <span className="flex items-center gap-1.5 text-on-surface-variant">
                <Clock className="h-4 w-4" /> {c.totalHours}h content
              </span>
              <span className="flex items-center gap-1.5 text-on-surface-variant">
                <Globe className="h-4 w-4" /> {c.language ?? "English"}
              </span>
            </div>

            {c.instructor.profilePublic && c.instructor.slug ? (
              <Link
                href={`/instructors/${c.instructor.slug}`}
                className="mt-6 flex items-center gap-3 rounded-xl transition hover:bg-surface-container-low/80 -m-2 p-2"
              >
                <div
                  className="h-10 w-10 rounded-full bg-cover bg-center"
                  style={{
                    backgroundImage: c.instructor.avatarUrl
                      ? `url(${c.instructor.avatarUrl})`
                      : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(c.instructor.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                  }}
                />
                <div>
                  <p className="text-sm font-bold group-hover:text-primary">{c.instructor.name}</p>
                  <p className="text-xs text-on-surface-variant">
                    {c.instructor.headline ?? "Instructor"} · View profile
                  </p>
                </div>
              </Link>
            ) : (
              <div className="mt-6 flex items-center gap-3 -m-2 p-2">
                <div
                  className="h-10 w-10 rounded-full bg-cover bg-center"
                  style={{
                    backgroundImage: c.instructor.avatarUrl
                      ? `url(${c.instructor.avatarUrl})`
                      : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(c.instructor.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                  }}
                />
                <div>
                  <p className="text-sm font-bold">{c.instructor.name}</p>
                  <p className="text-xs text-on-surface-variant">
                    {c.instructor.headline ?? "Instructor"}
                  </p>
                </div>
              </div>
            )}
          </div>

          <aside className="surface-card overflow-hidden sticky top-20 self-start">
            <div
              className="aspect-video bg-cover bg-center"
              style={{
                backgroundImage: c.thumbnailUrl
                  ? `url(${c.thumbnailUrl})`
                  : "linear-gradient(135deg, #004ac6, #2563eb)",
              }}
            />
            <div className="p-6">
              <p className="font-headline text-3xl font-extrabold">
                {c.priceCents === 0 ? "Free" : formatCurrency(c.priceCents)}
              </p>
              {c.isEnrolled ? (
                <Link
                  href={`/learn/${c.id}`}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-headline font-bold text-white"
                >
                  <PlayCircle className="h-5 w-5" /> Continue learning
                </Link>
              ) : session ? (
                <EnrollButton courseId={c.id} />
              ) : (
                <Link
                  href={`/login?from=/courses/${c.slug}`}
                  className="soul-gradient mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-headline font-bold text-white"
                >
                  Sign in to enroll
                </Link>
              )}

              {session && !c.isEnrolled && (
                <WishlistButton courseId={c.id} initial={c.inWishlist} />
              )}

              <ul className="mt-6 space-y-3 text-sm text-on-surface-variant">
                <li className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" /> {c.curriculum.length} modules ·{" "}
                  {totalLessons} lessons
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" /> {c.totalHours} hours of content
                </li>
                <li className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" /> Certificate on completion
                </li>
                <li className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-primary" /> {c.language ?? "English"} · lifetime
                  access
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          {c.description && (
            <section>
              <h2 className="mb-3 font-headline text-2xl font-extrabold">About this course</h2>
              <p className="text-on-surface-variant leading-relaxed whitespace-pre-line">
                {c.description}
              </p>
            </section>
          )}

          <section>
            <h2 className="mb-4 font-headline text-2xl font-extrabold">Curriculum</h2>
            {c.curriculum.length === 0 ? (
              <div className="surface-card flex flex-col items-center justify-center p-10 text-center">
                <BookOpen className="h-8 w-8 text-on-surface-variant/50" />
                <p className="mt-3 font-headline text-base font-bold">Curriculum coming soon</p>
                <p className="mt-1 text-sm text-on-surface-variant">
                  The instructor is still preparing lessons for this course.
                </p>
              </div>
            ) : (
            <PublicCurriculum modules={c.curriculum} />
            )}
          </section>

          <section>
            <h2 className="mb-4 font-headline text-2xl font-extrabold">Instructor</h2>
            {c.instructor.profilePublic && c.instructor.slug ? (
              <Link
                href={`/instructors/${c.instructor.slug}`}
                className="surface-card group flex gap-5 p-6 transition hover:border-primary/30 hover:shadow-md"
              >
                <div
                  className="h-24 w-24 shrink-0 rounded-2xl bg-cover bg-center ring-2 ring-outline-variant/20 transition group-hover:ring-primary/30"
                  style={{
                    backgroundImage: c.instructor.avatarUrl
                      ? `url(${c.instructor.avatarUrl})`
                      : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(c.instructor.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-headline text-xl font-extrabold text-on-surface group-hover:text-primary">
                    {c.instructor.name}
                  </p>
                  <p className="mt-1 text-sm text-on-surface-variant">
                    {c.instructor.headline ?? "Course instructor"}
                  </p>
                  <div className="mt-2 flex items-center gap-1 text-sm font-bold">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {c.instructor.rating.toFixed(1)} instructor rating
                  </div>
                  {c.instructor.bio && (
                    <p className="mt-3 line-clamp-2 text-sm text-on-surface-variant">{c.instructor.bio}</p>
                  )}
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary">
                    View full profile
                    <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ) : (
              <div className="surface-card flex gap-5 p-6">
                <div
                  className="h-24 w-24 shrink-0 rounded-2xl bg-cover bg-center ring-2 ring-outline-variant/20"
                  style={{
                    backgroundImage: c.instructor.avatarUrl
                      ? `url(${c.instructor.avatarUrl})`
                      : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(c.instructor.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-headline text-xl font-extrabold text-on-surface">
                    {c.instructor.name}
                  </p>
                  <p className="mt-1 text-sm text-on-surface-variant">
                    {c.instructor.headline ?? "Course instructor"}
                  </p>
                  <div className="mt-2 flex items-center gap-1 text-sm font-bold">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {c.instructor.rating.toFixed(1)} instructor rating
                  </div>
                  {c.instructor.bio && (
                    <p className="mt-3 line-clamp-2 text-sm text-on-surface-variant">{c.instructor.bio}</p>
                  )}
                </div>
              </div>
            )}
          </section>

          {c.reviews.length > 0 && (
            <section>
              <h2 className="mb-4 font-headline text-2xl font-extrabold">Student reviews</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {c.reviews.map((r) => (
                  <div key={r.id} className="surface-card p-5">
                    <div className="mb-3 flex items-center gap-3">
                      <div
                        className="h-10 w-10 rounded-full bg-cover bg-center"
                        style={{
                          backgroundImage: r.studentAvatar
                            ? `url(${r.studentAvatar})`
                            : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(r.studentName)}&backgroundColor=004ac6&textColor=ffffff)`,
                        }}
                      />
                      <div>
                        <p className="text-sm font-bold">{r.studentName}</p>
                        <p className="text-xs text-on-surface-variant">{formatDate(r.createdAt)}</p>
                      </div>
                      <div className="ml-auto flex text-amber-400">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    {r.comment && (
                      <p className="text-sm text-on-surface-variant">{r.comment}</p>
                    )}
                    {r.teacherResponse && (
                      <div className="mt-3 rounded-lg border-l-4 border-l-primary bg-primary/5 p-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">
                          Instructor response
                        </p>
                        <p className="mt-1 text-sm text-on-surface">{r.teacherResponse}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        <aside>
          <div className="surface-card p-6">
            <h3 className="mb-3 font-headline text-sm font-bold uppercase tracking-widest text-on-surface-variant">
              What you'll learn
            </h3>
            <ul className="space-y-2 text-sm">
              {[
                "Build production-ready projects with industry best practices",
                "Deep understanding of core concepts through hands-on exercises",
                "Master advanced patterns to ship confidently",
                "Network with peers and mentors in live Q&A",
              ].map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
