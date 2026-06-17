import Link from "next/link";
import { useRouter } from "next/router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Archive,
  ArchiveRestore,
  Eye,
  EyeOff,
  Layers,
  Rocket,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button, Skeleton } from "@lms/ui";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { StatusBadge } from "@/pages/students";
import { CourseDetailTabs } from "./tabs";

type CourseHeader = {
  course: {
    id: string;
    title: string;
    subtitle: string | null;
    thumbnailUrl: string | null;
    priceCents: number;
    status: string;
    compliance: string;
    isFeatured: boolean;
    totalModules: number;
    avgRating: number;
    totalReviews: number;
    totalStudents: number;
    instructor: { user: { name: string; email: string } };
    modules: Array<{ lessons: Array<{ id: string }> }>;
  };
};

const STATUS_CHIPS: Record<string, string> = {
  PUBLISHED: "bg-secondary/10 text-secondary",
  DRAFT: "bg-surface-container-high text-on-surface-variant",
  PENDING_REVIEW: "bg-tertiary/10 text-tertiary",
  REJECTED: "bg-error-container/60 text-on-error-container",
  HIDDEN: "bg-surface-container-high text-on-surface-variant",
  ARCHIVED: "bg-surface-container-high text-on-surface-variant",
};

export function CourseDetailShell({
  children,
  onStatusChange,
  onFeatureChange,
  onArchive,
  onUnarchive,
  statusPending,
  featurePending,
  archivePending,
}: {
  children: React.ReactNode;
  onStatusChange?: (status: string) => void;
  onFeatureChange?: (featured: boolean) => void;
  onArchive?: () => void;
  onUnarchive?: () => void;
  statusPending?: boolean;
  featurePending?: boolean;
  archivePending?: boolean;
}) {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;

  const { data, isLoading } = useQuery<CourseHeader>({
    queryKey: ["admin-course", id],
    queryFn: async () => (await api.get<CourseHeader>(`/admin/courses/${id}`)).data,
    enabled: Boolean(id),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  const c = data.course;
  const totalLessons = c.modules.reduce((s, m) => s + m.lessons.length, 0);

  return (
    <div className="space-y-6">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>

      <div className="surface-card flex flex-col gap-6 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-5">
          <div className="h-24 w-40 shrink-0 overflow-hidden rounded-lg bg-surface-container-high">
            {c.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.thumbnailUrl} alt={c.title} className="h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_CHIPS[c.status] ?? STATUS_CHIPS.DRAFT}`}
              >
                {c.status.replace("_", " ")}
              </span>
              <StatusBadge status={c.compliance} />
              <span className="text-xs font-bold text-on-surface">{formatCurrency(c.priceCents)}</span>
            </div>
            <h1 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">{c.title}</h1>
            {c.subtitle && <p className="mt-1 text-sm text-on-surface-variant">{c.subtitle}</p>}
            <p className="mt-1 text-xs text-on-surface-variant">
              By {c.instructor.user.name} · {c.instructor.user.email}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-on-surface-variant">
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-tertiary text-tertiary" />
                {c.avgRating.toFixed(2)} ({c.totalReviews} reviews)
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" /> {formatNumber(c.totalStudents)} students
              </span>
              <span className="flex items-center gap-1">
                <Layers className="h-3 w-3" /> {c.totalModules} modules · {totalLessons} lessons
              </span>
            </div>
          </div>
        </div>

        {onStatusChange && onFeatureChange && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={c.isFeatured ? "secondary" : "outline"}
              onClick={() => onFeatureChange(!c.isFeatured)}
              disabled={featurePending || c.status === "ARCHIVED"}
            >
              <Sparkles className="mr-1 h-4 w-4" /> {c.isFeatured ? "Featured" : "Feature"}
            </Button>
            {c.status === "ARCHIVED" ? (
              onUnarchive && (
                <Button size="sm" variant="outline" onClick={onUnarchive} disabled={archivePending}>
                  <ArchiveRestore className="mr-1 h-4 w-4" /> Restore to draft
                </Button>
              )
            ) : (
              <>
                {c.status !== "PUBLISHED" ? (
                  <Button size="sm" onClick={() => onStatusChange("PUBLISHED")} disabled={statusPending}>
                    <Rocket className="mr-1 h-4 w-4" /> Publish
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onStatusChange("HIDDEN")}
                    disabled={statusPending}
                  >
                    <EyeOff className="mr-1 h-4 w-4" /> Hide
                  </Button>
                )}
                {c.status === "HIDDEN" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onStatusChange("PUBLISHED")}
                    disabled={statusPending}
                  >
                    <Eye className="mr-1 h-4 w-4" /> Unhide
                  </Button>
                )}
                {onArchive && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onArchive}
                    disabled={archivePending}
                    className="border-error-container/60 text-error hover:bg-error-container/30"
                  >
                    <Archive className="mr-1 h-4 w-4" /> Archive
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {id && <CourseDetailTabs courseId={id} />}
      {children}
    </div>
  );
}
