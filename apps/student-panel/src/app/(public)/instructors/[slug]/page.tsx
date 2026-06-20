import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  ExternalLink,
  Star,
  Users,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import { buildPageMetadata } from "@/lib/seo";
import { formatCurrency, formatDate } from "@/lib/format";
import { InstructorIntroVideo } from "@/components/instructor/intro-video";

export const dynamic = "force-dynamic";

type InstructorProfile = {
  id: string;
  slug: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  headline: string | null;
  expertise: string[];
  verificationStatus: string;
  contributorTier: string | null;
  joinedAt: string;
  social: {
    linkedInUrl: string | null;
    websiteUrl: string | null;
    youtubeUrl: string | null;
    twitterHandle: string | null;
  };
  introVideo: {
    hlsUrl: string | null;
    videoUrl: string | null;
    posterUrl: string | null;
  };
  stats: {
    publishedCourses: number;
    totalStudents: number;
    publicRating: number;
    totalReviews: number;
  };
  courses: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    thumbnailUrl: string | null;
    priceCents: number;
    level: string | null;
    totalHours: number;
    totalStudents: number;
    avgRating: number;
    totalReviews: number;
    isBestseller: boolean;
    isFeatured: boolean;
    category: { name: string; slug: string } | null;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    course: { title: string; slug: string };
    student: { name: string; avatarUrl: string | null };
  }>;
};

function avatarUrl(name: string, url: string | null) {
  return (
    url ??
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=004ac6&textColor=ffffff`
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const p = await apiGet<InstructorProfile>(`/api/student/instructors/${slug}`, { noAuth: true });
    return buildPageMetadata({
      pageTitle: `${p.name} · Instructor`,
      description: p.headline ?? `Learn from ${p.name} on our platform.`,
      canonical: `/instructors/${slug}`,
      image: p.avatarUrl,
    });
  } catch {
    return { title: { absolute: "Instructor" } };
  }
}

export default async function InstructorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let profile: InstructorProfile;
  try {
    profile = await apiGet<InstructorProfile>(`/api/student/instructors/${slug}`, { noAuth: true });
  } catch {
    notFound();
  }

  if (profile.slug !== slug) {
    redirect(`/instructors/${profile.slug}`);
  }

  const hasIntroVideo = Boolean(
    profile.introVideo.hlsUrl || profile.introVideo.videoUrl || profile.introVideo.posterUrl,
  );
  const hasSocial = Object.values(profile.social).some(Boolean);

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden border-b border-outline-variant/30 bg-surface-container-low">
        <div className="pointer-events-none absolute inset-0 soul-gradient opacity-[0.07]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/4 h-56 w-56 rounded-full bg-secondary/15 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-6 pb-12 pt-8">
          <Link
            href="/catalog"
            className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> Back to catalog
          </Link>

          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div
                className="h-28 w-28 shrink-0 rounded-3xl bg-cover bg-center shadow-xl ring-4 ring-surface-container-lowest"
                style={{ backgroundImage: `url(${avatarUrl(profile.name, profile.avatarUrl)})` }}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl">
                    {profile.name}
                  </h1>
                  {profile.verificationStatus === "VERIFIED" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified
                    </span>
                  )}
                  {profile.contributorTier && (
                    <span className="rounded-full bg-tertiary/10 px-2.5 py-1 text-xs font-bold text-tertiary">
                      {profile.contributorTier}
                    </span>
                  )}
                </div>
                {profile.headline && (
                  <p className="mt-2 max-w-xl text-lg text-on-surface-variant">{profile.headline}</p>
                )}
                <p className="mt-2 text-sm text-on-surface-variant">
                  Instructor since {formatDate(profile.joinedAt, { month: "long", year: "numeric" })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">
              <StatCard
                icon={<BookOpen className="h-4 w-4" />}
                label="Courses"
                value={profile.stats.publishedCourses.toString()}
              />
              <StatCard
                icon={<Users className="h-4 w-4" />}
                label="Students"
                value={profile.stats.totalStudents.toLocaleString()}
              />
              <StatCard
                icon={<Star className="h-4 w-4" />}
                label="Rating"
                value={profile.stats.publicRating > 0 ? profile.stats.publicRating.toFixed(1) : "—"}
              />
              <StatCard
                icon={<Star className="h-4 w-4" />}
                label="Reviews"
                value={profile.stats.totalReviews.toLocaleString()}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
          <div className="space-y-8">
            {profile.bio && (
              <section className="surface-card p-8">
                <h2 className="font-headline text-xl font-extrabold text-on-surface">About</h2>
                <p className="mt-4 whitespace-pre-wrap leading-relaxed text-on-surface-variant">
                  {profile.bio}
                </p>
              </section>
            )}

            {profile.expertise.length > 0 && (
              <section>
                <h2 className="mb-4 font-headline text-xl font-extrabold text-on-surface">
                  Expertise
                </h2>
                <div className="flex flex-wrap gap-2">
                  {profile.expertise.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {hasSocial && (
              <section className="surface-card p-6">
                <h2 className="mb-4 font-headline text-sm font-bold uppercase tracking-widest text-on-surface-variant">
                  Connect
                </h2>
                <div className="flex flex-wrap gap-3">
                  {profile.social.websiteUrl && (
                    <SocialLink href={profile.social.websiteUrl} label="Website" />
                  )}
                  {profile.social.linkedInUrl && (
                    <SocialLink href={profile.social.linkedInUrl} label="LinkedIn" />
                  )}
                  {profile.social.youtubeUrl && (
                    <SocialLink href={profile.social.youtubeUrl} label="YouTube" />
                  )}
                  {profile.social.twitterHandle && (
                    <SocialLink
                      href={`https://twitter.com/${profile.social.twitterHandle.replace(/^@/, "")}`}
                      label={profile.social.twitterHandle}
                    />
                  )}
                </div>
              </section>
            )}
          </div>

          {hasIntroVideo && (
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="surface-card overflow-hidden p-1">
                <div className="border-b border-outline-variant/30 px-5 py-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                    Meet your instructor
                  </p>
                  <p className="mt-1 font-headline text-lg font-extrabold">Intro video</p>
                </div>
                <div className="p-4">
                  <InstructorIntroVideo
                    hlsUrl={profile.introVideo.hlsUrl}
                    videoUrl={profile.introVideo.videoUrl}
                    posterUrl={profile.introVideo.posterUrl}
                    title={profile.name}
                  />
                </div>
              </div>
            </aside>
          )}
        </div>

        <section className="mt-14">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-headline text-2xl font-extrabold text-on-surface">
                Courses by {profile.name.split(" ")[0]}
              </h2>
              <p className="mt-1 text-on-surface-variant">
                {profile.stats.publishedCourses} published course
                {profile.stats.publishedCourses === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {profile.courses.map((c) => (
              <Link
                key={c.id}
                href={`/courses/${c.slug}`}
                className="surface-card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div
                  className="aspect-video bg-cover bg-center"
                  style={{
                    backgroundImage: c.thumbnailUrl
                      ? `url(${c.thumbnailUrl})`
                      : "linear-gradient(135deg, #004ac6, #2563eb)",
                  }}
                />
                <div className="p-5">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                    {c.category && <span className="text-primary">{c.category.name}</span>}
                    {c.isBestseller && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">Bestseller</span>
                    )}
                    {c.level && <span className="text-on-surface-variant">{c.level}</span>}
                  </div>
                  <h3 className="font-headline text-lg font-extrabold leading-snug text-on-surface group-hover:text-primary">
                    {c.title}
                  </h3>
                  {c.subtitle && (
                    <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{c.subtitle}</p>
                  )}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-bold">{c.avgRating.toFixed(1)}</span>
                      <span className="text-xs text-on-surface-variant">
                        ({c.totalStudents.toLocaleString()})
                      </span>
                    </div>
                    <span className="font-headline font-extrabold text-on-surface">
                      {c.priceCents === 0 ? "Free" : formatCurrency(c.priceCents)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {profile.reviews.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-headline text-2xl font-extrabold text-on-surface">
              What students say
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {profile.reviews.map((r) => (
                <article key={r.id} className="surface-card p-6">
                  <div className="flex items-start gap-3">
                    <div
                      className="h-10 w-10 shrink-0 rounded-full bg-cover bg-center"
                      style={{
                        backgroundImage: `url(${avatarUrl(r.student.name, r.student.avatarUrl)})`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-on-surface">{r.student.name}</p>
                        <div className="flex">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < r.rating ? "fill-amber-400 text-amber-400" : "text-outline-variant"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <Link
                        href={`/courses/${r.course.slug}`}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        {r.course.title}
                      </Link>
                    </div>
                  </div>
                  {r.comment && (
                    <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
                      &ldquo;{r.comment}&rdquo;
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest/80 px-4 py-3 text-center backdrop-blur-sm">
      <div className="mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <p className="font-headline text-xl font-extrabold text-on-surface">{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">{label}</p>
    </div>
  );
}

function SocialLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-container-low px-4 py-2.5 text-sm font-semibold text-on-surface transition hover:border-primary/40 hover:bg-primary/5"
    >
      {label}
      <ExternalLink className="h-3 w-3 text-on-surface-variant" />
    </a>
  );
}
