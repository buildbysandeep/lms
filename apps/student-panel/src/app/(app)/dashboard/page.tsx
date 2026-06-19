import Link from "next/link";
import {
  Flame,
  Trophy,
  BookOpen,
  Heart,
  TrendingUp,
  PlayCircle,
  ArrowRight,
  Award,
  Sparkles,
  Zap,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import { timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

type Overview = {
  profile: { id: string; name: string; avatarUrl: string | null; headline: string | null };
  stats: {
    totalXP: number;
    weeklyXP: number;
    weeklyGoalXP: number;
    streakDays: number;
    longestStreak: number;
    enrollmentCount: number;
    certificateCount: number;
    wishlistCount: number;
    activeCount: number;
    completedCount: number;
  };
  activeCourses: Array<{
    id: string;
    enrollmentId: string;
    slug: string;
    title: string;
    subtitle: string | null;
    thumbnailUrl: string | null;
    progressPercent: number;
    completedUnits: number;
    totalUnits: number;
    lastAccessedAt: string | null;
    category: string | null;
    instructor: { name: string; avatarUrl: string | null };
  }>;
  completedCourses: Array<{
    id: string;
    slug: string;
    title: string;
    thumbnailUrl: string | null;
    completedAt: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    title: string;
    details: string | null;
    createdAt: string;
  }>;
  nextMilestone: { enrollmentId: string; courseId: string; courseTitle: string; progressPercent: number } | null;
};

export default async function DashboardPage() {
  const data = await apiGet<Overview>("/api/student/my-courses");

  const weeklyGoalPct = Math.min(100, Math.round((data.stats.weeklyXP / Math.max(1, data.stats.weeklyGoalXP)) * 100));

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <div className="soul-gradient relative overflow-hidden rounded-3xl p-8 text-white">
          <div className="absolute right-[-40px] top-[-40px] h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <p className="text-xs font-bold uppercase tracking-widest text-white/80">
            Welcome back, {data.profile.name.split(" ")[0]}
          </p>
          <h1 className="mt-2 font-headline text-3xl font-extrabold md:text-4xl">
            {data.stats.activeCount > 0
              ? "Ready to keep building momentum?"
              : "Let's start your first course today"}
          </h1>
          <p className="mt-2 max-w-lg text-sm text-white/80">
            You have {data.stats.activeCount} active course{data.stats.activeCount === 1 ? "" : "s"},{" "}
            {data.stats.completedCount} completed, and a {data.stats.streakDays}-day streak going
            strong.
          </p>
          {data.nextMilestone ? (
            <Link
              href={`/learn/${data.nextMilestone.courseId}`}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-3 font-headline font-bold backdrop-blur hover:bg-white/25"
            >
              <PlayCircle className="h-4 w-4" />
              Continue: {data.nextMilestone.courseTitle}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/catalog"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-3 font-headline font-bold backdrop-blur hover:bg-white/25"
            >
              <Sparkles className="h-4 w-4" />
              Browse courses
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <div className="surface-card p-6">
          <div className="flex items-center justify-between">
            <p className="font-headline text-sm font-bold">Weekly goal</p>
            <Zap className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-3xl font-extrabold">
            {data.stats.weeklyXP.toLocaleString()}{" "}
            <span className="text-base font-semibold text-on-surface-variant">
              / {data.stats.weeklyGoalXP.toLocaleString()} XP
            </span>
          </p>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-container-high">
            <div
              className="soul-gradient h-full rounded-full"
              style={{ width: `${weeklyGoalPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-on-surface-variant">
            {weeklyGoalPct}% of your weekly goal — keep going!
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {[
          {
            Icon: Flame,
            label: "Current streak",
            value: `${data.stats.streakDays} days`,
            caption: `Longest ${data.stats.longestStreak}d`,
            tone: "text-amber-500",
          },
          {
            Icon: Trophy,
            label: "Total XP",
            value: data.stats.totalXP.toLocaleString(),
            caption: "Keep earning!",
            tone: "text-primary",
          },
          {
            Icon: BookOpen,
            label: "Enrollments",
            value: data.stats.enrollmentCount,
            caption: `${data.stats.activeCount} active`,
            tone: "text-blue-600",
          },
          {
            Icon: Award,
            label: "Certificates",
            value: data.stats.certificateCount,
            caption: "Completed courses",
            tone: "text-emerald-600",
          },
        ].map((s) => (
          <div key={s.label} className="surface-card p-5">
            <s.Icon className={`h-5 w-5 ${s.tone}`} />
            <p className="mt-3 font-headline text-2xl font-extrabold">{s.value}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
              {s.label}
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">{s.caption}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-headline text-2xl font-extrabold">Keep learning</h2>
            <Link href="/my-courses" className="text-sm font-bold text-primary hover:underline">
              See all
            </Link>
          </div>

          {data.activeCourses.length === 0 ? (
            <div className="surface-card p-10 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-primary" />
              <h3 className="mt-3 font-headline text-lg font-extrabold">No active courses yet</h3>
              <p className="mt-1 text-sm text-on-surface-variant">
                Browse our catalog and enroll to start learning.
              </p>
              <Link
                href="/catalog"
                className="soul-gradient mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white"
              >
                Browse courses
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.activeCourses.slice(0, 4).map((c) => (
                <Link
                  key={c.id}
                  href={`/learn/${c.id}`}
                  className="surface-card group overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div
                    className="aspect-[16/9] bg-cover bg-center"
                    style={{
                      backgroundImage: c.thumbnailUrl
                        ? `url(${c.thumbnailUrl})`
                        : "linear-gradient(135deg, #004ac6, #2563eb)",
                    }}
                  />
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                      {c.category ?? "Course"}
                    </p>
                    <p className="font-headline text-base font-extrabold leading-tight group-hover:text-primary">
                      {c.title}
                    </p>
                    <p className="mt-2 text-xs text-on-surface-variant">
                      {c.completedUnits}/{c.totalUnits} lessons ·{" "}
                      {c.lastAccessedAt ? timeAgo(c.lastAccessedAt) : "not started"}
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${c.progressPercent}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs font-bold">{c.progressPercent}% complete</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="surface-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-headline text-lg font-extrabold">Recent activity</h3>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No activity yet.</p>
            ) : (
              <ul className="space-y-4">
                {data.recentActivity.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <div>
                      <p className="font-semibold">{a.title}</p>
                      {a.details && (
                        <p className="text-xs text-on-surface-variant">{a.details}</p>
                      )}
                      <p className="text-xs text-on-surface-variant">{timeAgo(a.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-headline text-lg font-extrabold">Wishlist</h3>
              <Heart className="h-4 w-4 text-primary" />
            </div>
            <p className="text-sm text-on-surface-variant">
              You have {data.stats.wishlistCount} course{data.stats.wishlistCount === 1 ? "" : "s"} saved for later.
            </p>
            <Link
              href="/wishlist"
              className="mt-3 flex items-center gap-1 text-sm font-bold text-primary hover:underline"
            >
              View wishlist <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
