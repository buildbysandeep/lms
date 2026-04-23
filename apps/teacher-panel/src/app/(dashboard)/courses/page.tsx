import { apiGet } from "@/lib/api";
import { formatCurrency, formatNumber, relativeTime } from "@lms/ui";
import {
  BookOpen,
  CheckCircle2,
  CircleDashed,
  FileEdit,
  Plus,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";

type CourseItem = {
  id: string;
  title: string;
  subtitle: string | null;
  thumbnailUrl: string | null;
  status: string;
  editorStep: string;
  priceCents: number;
  totalStudents: number;
  totalRevenueCents: number;
  avgRating: number;
  totalReviews: number;
  category: { id: string; name: string; colorHex: string | null } | null;
  lastContentEditAt: string;
  tagLine: string | null;
};

type Summary = {
  total: number;
  publishedCount: number;
  draftCount: number;
  totalEnrollments: number;
  reviewCount: number;
  avgRating: number;
  netEarningsCents: number;
  enrollmentGrowthPct: number;
};

type Response = { items: CourseItem[]; summary: Summary };

export const dynamic = "force-dynamic";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const params = await searchParams;
  const filter = (params.filter as "all" | "published" | "drafts") ?? "all";
  const { items, summary } = await apiGet<Response>(
    `/api/teacher/courses/?filter=${filter}`,
  );

  return (
    <div className="space-y-8">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Instructor studio</p>
          <h1 className="mt-1 font-headline text-3xl font-extrabold text-on-surface">My Courses</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Build, manage, and publish your curriculum.
          </p>
        </div>
        <Link
          href="/courses/new"
          className="soul-gradient flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20"
        >
          <Plus className="h-4 w-4" />
          New course
        </Link>
      </header>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <SummaryCard Icon={BookOpen} label="Total courses" value={summary.total.toString()} />
        <SummaryCard
          Icon={Users}
          label="Total enrollments"
          value={formatNumber(summary.totalEnrollments)}
          hint={`${summary.enrollmentGrowthPct >= 0 ? "+" : ""}${summary.enrollmentGrowthPct}% vs prev month`}
        />
        <SummaryCard
          Icon={TrendingUp}
          label="Net earnings (80%)"
          value={formatCurrency(summary.netEarningsCents)}
        />
        <SummaryCard
          Icon={Star}
          label="Avg rating"
          value={summary.avgRating.toFixed(2)}
          hint={`${summary.reviewCount} reviews`}
        />
      </section>

      <nav className="flex items-center gap-2">
        {(["all", "published", "drafts"] as const).map((f) => (
          <Link
            key={f}
            href={`/courses?filter=${f}`}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold capitalize ${
              filter === f
                ? "border-primary bg-primary text-on-primary"
                : "border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            {f === "all" ? "All courses" : f}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center p-16 text-center">
          <BookOpen className="mb-4 h-10 w-10 text-on-surface-variant" />
          <h3 className="font-headline text-xl font-bold">No courses yet</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            Start building your first course to share your expertise.
          </p>
          <Link
            href="/courses/new"
            className="soul-gradient mt-6 rounded-xl px-5 py-3 text-sm font-bold text-white"
          >
            Create new course
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((c) => (
            <CourseCard key={c.id} c={c} />
          ))}
        </section>
      )}
    </div>
  );
}

function SummaryCard({
  Icon,
  label,
  value,
  hint,
}: {
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="surface-card p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p className="mt-1 font-headline text-xl font-extrabold text-on-surface">{value}</p>
      {hint && <p className="mt-1 text-xs text-on-surface-variant">{hint}</p>}
    </div>
  );
}

const STATUS_STYLES: Record<string, { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }> =
  {
    PUBLISHED: {
      label: "Published",
      className: "bg-secondary/10 text-secondary",
      Icon: CheckCircle2,
    },
    DRAFT: { label: "Draft", className: "bg-surface-container-high text-on-surface-variant", Icon: FileEdit },
    PENDING_REVIEW: {
      label: "In review",
      className: "bg-tertiary/10 text-tertiary",
      Icon: CircleDashed,
    },
    REJECTED: { label: "Rejected", className: "bg-error-container/60 text-on-error-container", Icon: CircleDashed },
    ARCHIVED: { label: "Archived", className: "bg-surface-container-high text-on-surface-variant", Icon: FileEdit },
  };

function CourseCard({ c }: { c: CourseItem }) {
  const status = STATUS_STYLES[c.status] ?? STATUS_STYLES.DRAFT;
  const StatusIcon = status.Icon;
  return (
    <Link
      href={`/courses/${c.id}/curriculum`}
      className="group surface-card overflow-hidden transition-shadow hover:shadow-panel"
    >
      <div className="relative aspect-[16/9] bg-surface-container-high">
        {c.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.thumbnailUrl} alt={c.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
            <BookOpen className="h-8 w-8" />
          </div>
        )}
        <span className={`chip absolute left-3 top-3 ${status.className}`}>
          <StatusIcon className="h-3 w-3" />
          {status.label}
        </span>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-headline text-lg font-bold text-on-surface group-hover:text-primary">
            {c.title}
          </h3>
          <span className="font-headline text-sm font-bold text-primary whitespace-nowrap">
            {formatCurrency(c.priceCents)}
          </span>
        </div>
        {c.subtitle && (
          <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{c.subtitle}</p>
        )}
        <div className="mt-4 flex items-center justify-between text-xs text-on-surface-variant">
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" /> {formatNumber(c.totalStudents)} students
          </span>
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3 fill-tertiary text-tertiary" />
            {c.avgRating.toFixed(1)} ({c.totalReviews})
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-outline-variant/40 pt-3 text-xs">
          <span className="text-on-surface-variant">Edited {relativeTime(c.lastContentEditAt)}</span>
          <span className="font-semibold text-primary">Open studio →</span>
        </div>
      </div>
    </Link>
  );
}
