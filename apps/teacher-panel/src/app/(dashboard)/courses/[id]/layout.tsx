import { apiGet } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { formatCurrency, formatNumber } from "@lms/ui";
import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";
import { CourseTabs } from "./tabs";
import { CoursePublishActions } from "./publish-actions";

export const dynamic = "force-dynamic";

type CourseDetail = {
  id: string;
  title: string;
  subtitle: string | null;
  status: string;
  priceCents: number;
  thumbnailUrl: string | null;
  deletionRequestedAt: string | null;
  avgRating: number;
  totalReviews: number;
  totalStudents: number;
  _count: { enrollments: number; reviews: number };
};

type Readiness = {
  ready: boolean;
  items: Array<{ key: string; label: string; passed: boolean }>;
};

const STATUS_CHIPS: Record<string, string> = {
  PUBLISHED: "bg-secondary/10 text-secondary",
  DRAFT: "bg-surface-container-high text-on-surface-variant",
  PENDING_REVIEW: "bg-tertiary/10 text-tertiary",
  REJECTED: "bg-error-container/60 text-on-error-container",
  ARCHIVED: "bg-surface-container-high text-on-surface-variant",
};

export default async function CourseLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  const [course, session, readiness] = await Promise.all([
    apiGet<CourseDetail>(`/api/teacher/courses/${id}`),
    getSession(),
    apiGet<Readiness>(`/api/teacher/courses/${id}/readiness`).catch(() => null),
  ]);
  const isVerified = session?.user?.teacherProfile?.verificationStatus === "VERIFIED";

  return (
    <div className="space-y-6">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>

      <header className="surface-card flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-5">
          <div className="h-24 w-40 shrink-0 overflow-hidden rounded-lg bg-surface-container-high">
            {course.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={course.thumbnailUrl} alt={course.title} className="h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`chip ${STATUS_CHIPS[course.status] ?? STATUS_CHIPS.DRAFT}`}>
                {course.status.replace("_", " ")}
              </span>
              <span className="text-xs text-on-surface-variant">
                {formatCurrency(course.priceCents)}
              </span>
            </div>
            <h1 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">
              {course.title}
            </h1>
            {course.subtitle && (
              <p className="mt-1 text-sm text-on-surface-variant">{course.subtitle}</p>
            )}
            <div className="mt-3 flex items-center gap-4 text-xs text-on-surface-variant">
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-tertiary text-tertiary" />
                {course.avgRating.toFixed(2)} ({course._count.reviews} reviews)
              </span>
              <span>· {formatNumber(course._count.enrollments)} students</span>
            </div>
          </div>
        </div>
        <CoursePublishActions
          courseId={course.id}
          status={course.status}
          isVerified={isVerified}
          deletionRequestedAt={course.deletionRequestedAt}
          initialReadiness={readiness}
        />
      </header>

      <CourseTabs courseId={course.id} />

      {children}
    </div>
  );
}
