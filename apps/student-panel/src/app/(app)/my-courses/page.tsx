import Link from "next/link";
import { BookOpen, CheckCircle2, Clock, PlayCircle } from "lucide-react";
import { apiGet } from "@/lib/api";
import { timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

type Overview = {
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
  stats: { activeCount: number; completedCount: number };
};

export default async function MyCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const tab = params.tab === "completed" ? "completed" : "active";
  const data = await apiGet<Overview>("/api/student/my-courses");
  const courses = tab === "active" ? data.activeCourses : data.completedCourses;

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-bold uppercase tracking-widest text-primary">My Courses</p>
        <h1 className="font-headline text-4xl font-extrabold tracking-tight">Your library</h1>
        <p className="mt-1 text-on-surface-variant">
          Everything you've enrolled in, in one place.
        </p>
      </header>

      <div className="flex items-center gap-2">
        <Link
          href="/my-courses"
          className={`rounded-full px-4 py-2 text-sm font-bold ${
            tab === "active"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
          }`}
        >
          Active ({data.stats.activeCount})
        </Link>
        <Link
          href="/my-courses?tab=completed"
          className={`rounded-full px-4 py-2 text-sm font-bold ${
            tab === "completed"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
          }`}
        >
          Completed ({data.stats.completedCount})
        </Link>
      </div>

      {courses.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-primary" />
          <h3 className="mt-4 font-headline text-xl font-extrabold">No courses here</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            {tab === "active"
              ? "You haven't enrolled in any active courses yet."
              : "Complete a course to see it here."}
          </p>
          <Link
            href="/catalog"
            className="soul-gradient mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
          >
            Browse catalog
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {tab === "active" &&
            data.activeCourses.map((c) => (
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
                <div className="p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                    {c.category ?? "Course"}
                  </p>
                  <h3 className="font-headline text-lg font-extrabold leading-tight group-hover:text-primary">
                    {c.title}
                  </h3>
                  <p className="mt-2 text-xs text-on-surface-variant">
                    {c.completedUnits}/{c.totalUnits} lessons
                    {c.lastAccessedAt ? ` · ${timeAgo(c.lastAccessedAt)}` : ""}
                  </p>
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${c.progressPercent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs font-bold">{c.progressPercent}% complete</p>

                  <div className="mt-4 flex items-center gap-2 text-xs font-bold text-primary">
                    <PlayCircle className="h-3.5 w-3.5" /> Continue
                  </div>
                </div>
              </Link>
            ))}
          {tab === "completed" &&
            data.completedCourses.map((c) => (
              <Link
                key={c.id}
                href={`/courses/${c.slug}`}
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
                <div className="p-5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <h3 className="mt-2 font-headline text-lg font-extrabold leading-tight group-hover:text-primary">
                    {c.title}
                  </h3>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    <Clock className="mr-1 inline h-3 w-3" />
                    Completed {timeAgo(c.completedAt)}
                  </p>
                </div>
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}
