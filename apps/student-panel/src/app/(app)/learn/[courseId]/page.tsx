import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  MessageCircleQuestion,
  PlayCircle,
  Star,
  Award,
  Megaphone,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import { formatDate, formatMinutes, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

type CourseHome = {
  course: {
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    thumbnailUrl: string | null;
    totalHours: number;
    totalModules: number;
    avgRating: number;
    totalReviews: number;
    category: string | null;
    instructor: { name: string; avatarUrl: string | null };
  };
  enrollment: {
    progressPercent: number;
    completedUnits: number;
    totalUnits: number;
    lastAccessedAt: string | null;
    status: "ACTIVE" | "COMPLETED";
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
      isPublished: boolean;
      percentWatched: number;
      completedAt: string | null;
    }>;
  }>;
  announcements: Array<{ id: string; title: string; body: string; sentAt: string | null }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    studentName: string;
    studentAvatar: string | null;
  }>;
  resumeLesson: { id: string; title: string; moduleTitle: string } | null;
  qnaCount: number;
};

export default async function CourseHomePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const data = await apiGet<CourseHome>(`/api/student/courses/${courseId}/home`);

  return (
    <div className="space-y-8">
      <div className="surface-card overflow-hidden">
        <div className="grid md:grid-cols-[1fr_380px]">
          <div className="p-8">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              {data.course.category ?? "Course"} · Enrolled
            </p>
            <h1 className="mt-2 font-headline text-3xl font-extrabold md:text-4xl">
              {data.course.title}
            </h1>
            {data.course.subtitle && (
              <p className="mt-2 text-on-surface-variant">{data.course.subtitle}</p>
            )}

            <div className="mt-5 flex items-center gap-3">
              <div
                className="h-10 w-10 rounded-full bg-cover bg-center"
                style={{
                  backgroundImage: data.course.instructor.avatarUrl
                    ? `url(${data.course.instructor.avatarUrl})`
                    : `url(https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(data.course.instructor.name)}&backgroundColor=004ac6&textColor=ffffff)`,
                }}
              />
              <div>
                <p className="text-sm font-bold">{data.course.instructor.name}</p>
                <p className="flex items-center gap-1 text-xs text-on-surface-variant">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {data.course.avgRating.toFixed(1)} · {data.course.totalReviews.toLocaleString()}{" "}
                  reviews
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-bold">
                  {data.enrollment.completedUnits} of {data.enrollment.totalUnits} lessons
                </span>
                <span className="font-bold text-primary">
                  {data.enrollment.progressPercent}% complete
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                <div
                  className="soul-gradient h-full rounded-full"
                  style={{ width: `${data.enrollment.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {data.resumeLesson && (
                <Link
                  href={`/lesson/${data.resumeLesson.id}`}
                  className="soul-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
                >
                  <PlayCircle className="h-4 w-4" />
                  {data.enrollment.progressPercent === 0
                    ? "Start learning"
                    : "Resume lesson"}
                </Link>
              )}
              <Link
                href={`/learn/${data.course.id}/qna`}
                className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-2.5 text-sm font-bold hover:bg-surface-container-high"
              >
                <MessageCircleQuestion className="h-4 w-4" />
                Q&A · {data.qnaCount}
              </Link>
              {data.enrollment.status === "COMPLETED" && (
                <Link
                  href="/certificates"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-5 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-200"
                >
                  <Award className="h-4 w-4" />
                  View certificate
                </Link>
              )}
            </div>
          </div>

          <div
            className="hidden bg-cover bg-center md:block"
            style={{
              backgroundImage: data.course.thumbnailUrl
                ? `url(${data.course.thumbnailUrl})`
                : "linear-gradient(135deg, #004ac6, #2563eb)",
            }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-headline text-2xl font-extrabold">Curriculum</h2>
            <span className="text-sm text-on-surface-variant">
              {data.course.totalModules} modules · {data.course.totalHours}h
            </span>
          </div>
          <div className="space-y-3">
            {data.curriculum.map((m, i) => (
              <div key={m.id} className="surface-card overflow-hidden">
                <div className="flex items-center justify-between bg-surface-container-low px-5 py-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                      Module {i + 1}
                    </p>
                    <p className="font-headline text-base font-extrabold">{m.title}</p>
                  </div>
                  <span className="text-xs text-on-surface-variant">
                    {m.lessons.length} lessons · {formatMinutes(m.durationMins)}
                  </span>
                </div>
                <ul className="divide-y divide-outline-variant/40">
                  {m.lessons.map((l) => (
                    <li key={l.id}>
                      <Link
                        href={`/lesson/${l.id}`}
                        className={`flex items-center justify-between px-5 py-3 text-sm hover:bg-surface-container-low ${
                          !l.isPublished ? "opacity-50" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {l.completedAt ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <PlayCircle className="h-4 w-4 text-primary" />
                          )}
                          <span>{l.title}</span>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                            {l.lessonType}
                          </span>
                        </div>
                        <span className="text-xs text-on-surface-variant">
                          {formatMinutes(l.durationMins)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-5">
          {data.announcements.length > 0 && (
            <div className="surface-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-headline text-base font-extrabold">Announcements</h3>
                <Megaphone className="h-4 w-4 text-primary" />
              </div>
              <div className="space-y-4 text-sm">
                {data.announcements.map((a) => (
                  <div key={a.id}>
                    <p className="font-bold">{a.title}</p>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      {a.sentAt ? timeAgo(a.sentAt) : "Draft"}
                    </p>
                    <div
                      className="mt-2 line-clamp-3 text-sm text-on-surface-variant"
                      dangerouslySetInnerHTML={{ __html: a.body }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="surface-card p-5">
            <h3 className="mb-3 font-headline text-base font-extrabold">Course at a glance</h3>
            <ul className="space-y-2 text-sm text-on-surface-variant">
              <li className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" /> {data.course.totalModules} modules
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" /> {data.course.totalHours}h of content
              </li>
              <li className="flex items-center gap-2">
                <Award className="h-4 w-4 text-primary" /> Certificate on completion
              </li>
              {data.enrollment.lastAccessedAt && (
                <li className="text-xs">
                  Last accessed {formatDate(data.enrollment.lastAccessedAt)}
                </li>
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
