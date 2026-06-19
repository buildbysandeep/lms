import { apiGet } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { formatCurrency, formatNumber, initials, relativeTime } from "@lms/ui";
import {
  ArrowUpRight,
  BookOpen,
  DollarSign,
  ShieldAlert,
  Star,
  Users,
} from "lucide-react";
import Link from "next/link";
import { RevenueChart } from "./revenue-chart";

export const dynamic = "force-dynamic";

type Dashboard = {
  moderation: {
    publicDisabled: boolean;
    profilePublic: boolean;
  };
  kpis: {
    totalRevenueCents: number;
    revenueTrendPct: number;
    activeStudents: number;
    avgRating: number;
    courseCount: number;
    publishedCount: number;
  };
  revenueByDay: { date: string; revenue: number }[];
  recentSales: {
    id: string;
    studentName: string;
    avatarUrl: string | null;
    courseTitle: string;
    amountCents: number;
    createdAt: string;
  }[];
  transactions: {
    id: string;
    studentName: string;
    studentEmail: string;
    avatarUrl: string | null;
    courseTitle: string;
    amountCents: number;
    status: string;
    createdAt: string;
  }[];
};

export default async function DashboardPage() {
  const [data, session] = await Promise.all([
    apiGet<Dashboard>("/api/teacher/dashboard/"),
    getSession(),
  ]);
  const { moderation, kpis, revenueByDay, recentSales, transactions } = data;
  const verification = session?.user?.teacherProfile?.verificationStatus ?? "PENDING";

  return (
    <div className="space-y-8">
      {moderation.publicDisabled && (
        <div className="flex items-start gap-3 rounded-2xl border border-error/40 bg-error/5 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-error" />
          <div>
            <p className="text-sm font-bold text-on-surface">Public listing disabled</p>
            <p className="mt-0.5 text-sm text-on-surface-variant">
              Your courses are hidden from the public catalog and marketing pages. Enrolled students
              can still access their courses. Contact platform support if you believe this is a
              mistake.
            </p>
          </div>
        </div>
      )}

      {!moderation.profilePublic && !moderation.publicDisabled && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-bold text-on-surface">Public profile hidden</p>
            <p className="mt-0.5 text-sm text-on-surface-variant">
              Your instructor profile page is not visible to students. Your courses may still appear
              in the catalog unless public listing is also disabled.
            </p>
          </div>
        </div>
      )}

      {verification !== "VERIFIED" && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            verification === "REJECTED"
              ? "border-error/40 bg-error/5"
              : "border-amber-500/40 bg-amber-500/5"
          }`}
        >
          <ShieldAlert
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              verification === "REJECTED" ? "text-error" : "text-amber-600"
            }`}
          />
          <div>
            <p className="text-sm font-bold text-on-surface">
              {verification === "REJECTED"
                ? "Your instructor application was not approved"
                : "Your instructor account is pending verification"}
            </p>
            <p className="mt-0.5 text-sm text-on-surface-variant">
              {verification === "REJECTED"
                ? "Please contact support for details. You can still edit drafts."
                : "You can build and edit draft courses now. Publishing sends your course to an admin for review until your account is verified."}
            </p>
          </div>
        </div>
      )}

      <header className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Overview</p>
          <h1 className="mt-1 font-headline text-3xl font-extrabold text-on-surface">
            Welcome back, {session?.user?.name?.split(" ")[0] ?? "instructor"}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Here's how your classroom is performing over the last 30 days.
          </p>
        </div>
        <Link
          href="/courses/new"
          className="soul-gradient rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20"
        >
          Create new course
        </Link>
      </header>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Total Revenue"
          value={formatCurrency(kpis.totalRevenueCents)}
          trend={kpis.revenueTrendPct}
          Icon={DollarSign}
          accent="bg-primary/10 text-primary"
        />
        <Kpi
          label="Active Students"
          value={formatNumber(kpis.activeStudents)}
          Icon={Users}
          accent="bg-secondary/10 text-secondary"
        />
        <Kpi
          label="Average Rating"
          value={kpis.avgRating.toFixed(2)}
          suffix=" / 5"
          Icon={Star}
          accent="bg-tertiary/10 text-tertiary"
        />
        <Kpi
          label="Published Courses"
          value={`${kpis.publishedCount}`}
          suffix={` of ${kpis.courseCount}`}
          Icon={BookOpen}
          accent="bg-primary-container/10 text-primary-container"
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="surface-card p-6 lg:col-span-2">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h3 className="font-headline text-lg font-bold">Revenue trend</h3>
              <p className="text-sm text-on-surface-variant">Daily sales over the last 30 days</p>
            </div>
          </div>
          <RevenueChart data={revenueByDay} />
        </div>

        <div className="surface-card p-6">
          <h3 className="font-headline text-lg font-bold">Recent sales</h3>
          <p className="text-sm text-on-surface-variant">Last 6 purchases</p>
          <ul className="mt-4 divide-y divide-outline-variant/40">
            {recentSales.length === 0 && (
              <li className="py-8 text-center text-sm text-on-surface-variant">No sales yet.</li>
            )}
            {recentSales.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-3">
                {s.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.avatarUrl}
                    alt={s.studentName}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {initials(s.studentName)}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-semibold text-on-surface">{s.studentName}</p>
                  <p className="truncate text-xs text-on-surface-variant">{s.courseTitle}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-on-surface">
                    {formatCurrency(s.amountCents)}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">{relativeTime(s.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-outline-variant/40 p-6">
          <div>
            <h3 className="font-headline text-lg font-bold">Recent transactions</h3>
            <p className="text-sm text-on-surface-variant">
              All purchase activity across your courses
            </p>
          </div>
          <Link
            href="/earnings"
            className="flex items-center gap-1 text-sm font-bold text-primary hover:underline"
          >
            View all <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-surface-container-low text-left text-xs uppercase tracking-wider text-on-surface-variant">
            <tr>
              <th className="px-6 py-3 font-bold">Student</th>
              <th className="px-6 py-3 font-bold">Course</th>
              <th className="px-6 py-3 font-bold">Amount</th>
              <th className="px-6 py-3 font-bold">Status</th>
              <th className="px-6 py-3 font-bold">Date</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} className="border-t border-outline-variant/30">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                      {initials(t.studentName)}
                    </div>
                    <div>
                      <p className="font-semibold text-on-surface">{t.studentName}</p>
                      <p className="text-xs text-on-surface-variant">{t.studentEmail}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-on-surface-variant">{t.courseTitle}</td>
                <td className="px-6 py-4 font-semibold text-on-surface">
                  {formatCurrency(t.amountCents)}
                </td>
                <td className="px-6 py-4">
                  <span className="chip bg-secondary-container/50 text-on-secondary-container">
                    {t.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-on-surface-variant">{relativeTime(t.createdAt)}</td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                  No transactions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Kpi({
  label,
  value,
  Icon,
  trend,
  accent,
  suffix,
}: {
  label: string;
  value: string;
  Icon: React.ComponentType<{ className?: string }>;
  trend?: number;
  accent: string;
  suffix?: string;
}) {
  return (
    <div className="surface-card p-6">
      <div className="flex items-start justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
        {typeof trend === "number" && (
          <span
            className={`chip ${trend >= 0 ? "bg-secondary/10 text-secondary" : "bg-error-container/60 text-on-error-container"}`}
          >
            {trend >= 0 ? "+" : ""}
            {trend.toFixed(1)}%
          </span>
        )}
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </p>
      <p className="mt-1 font-headline text-2xl font-extrabold text-on-surface">
        {value}
        {suffix && <span className="text-sm font-semibold text-on-surface-variant">{suffix}</span>}
      </p>
    </div>
  );
}
