import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  DollarSign,
  Download,
  RotateCcw,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from "recharts";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/shell/page-header";
import { ErrorScreen } from "@/components/shell/state-screens";
import { formatCompact, formatCurrency, formatNumber, initials, relativeTime } from "@/lib/utils";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@lms/ui";
type DashboardData = {
  kpis: {
    totalUsers: number;
    activeCourses: number;
    totalRevenueCents: number;
    refundRate: number;
  };
  alerts: { pendingApprovals: number; oldestApprovalAt: string | null; systemHealth: number; pendingPayouts?: number };
  growth: Array<{ label: string; value: number }>;
  activity: Array<{
    id: string;
    action: string;
    target: string | null;
    time: string;
    actor: { id: string; name: string; avatarUrl: string | null } | null;
  }>;
};

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get<DashboardData>("/admin/dashboard")).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mission control"
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "Administrator"}`}
        description="Live snapshot of platform health, approvals, and recent admin activity."
        actions={
          <>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" /> Export Report
            </Button>
            <Button size="sm" asChild>
              <Link href="/approvals">
                <ShieldIcon /> Review Approvals
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Users}
          label="Total Users"
          value={data ? formatCompact(data.kpis.totalUsers) : undefined}
          tone="success"
          loading={isLoading}
        />
        <KpiCard
          icon={BookOpen}
          label="Active Courses"
          value={data ? formatNumber(data.kpis.activeCourses) : undefined}
          tone="info"
          loading={isLoading}
        />
        <KpiCard
          icon={DollarSign}
          label="Revenue (all time)"
          value={data ? formatCurrency(data.kpis.totalRevenueCents) : undefined}
          tone="primary"
          loading={isLoading}
        />
        <KpiCard
          icon={RotateCcw}
          label="Refund Rate"
          value={data ? `${data.kpis.refundRate.toFixed(2)}%` : undefined}
          tone="warning"
          loading={isLoading}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>User Growth</CardTitle>
              <p className="text-sm text-on-surface-variant">Signups over the last 30 days</p>
            </div>
            <Badge variant="success">
              <TrendingUp className="h-3.5 w-3.5" /> Up trend
            </Badge>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="h-64 w-full">
              {data ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.growth}>
                    <defs>
                      <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#d9e3f4" vertical={false} />
                    <XAxis dataKey="label" stroke="#434655" fontSize={12} />
                    <YAxis stroke="#434655" fontSize={12} allowDecimals={false} />
                    <ReTooltip
                      contentStyle={{
                        background: "#ffffff",
                        borderRadius: 12,
                        border: "1px solid #c3c6d7",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#004ac6"
                      strokeWidth={2}
                      fill="url(#growthFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <Skeleton className="h-full w-full" />
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-tertiary" /> Critical Alerts
            </CardTitle>
            <p className="text-sm text-on-surface-variant">Items demanding immediate attention</p>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <AlertRow
              tone="warning"
              title={`${data?.alerts.pendingApprovals ?? 0} courses pending review`}
              description={
                data?.alerts.oldestApprovalAt
                  ? `Oldest submission ${relativeTime(data.alerts.oldestApprovalAt)}`
                  : "No backlog — great work!"
              }
              cta="Review queue"
              to="/approvals"
            />
            <AlertRow
              tone="info"
              title={`${data?.alerts.pendingPayouts ?? 0} payout${(data?.alerts.pendingPayouts ?? 0) === 1 ? "" : "s"} pending`}
              description={data?.alerts.pendingPayouts ? "Pending teacher payouts awaiting approval" : "No pending payouts — all clear!"}
              cta="Open payouts"
              to="/payouts"
            />
            <AlertRow
              tone="success"
              title="System health"
              description={`${data?.alerts.systemHealth ?? 0}% — all services nominal`}
              cta="View status"
              to="/settings"
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Admin Activity</CardTitle>
            <p className="text-sm text-on-surface-variant">Latest privileged events captured</p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/audit">
              <BarChart3 className="h-4 w-4" /> Open audit log
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/40">
              {data?.activity.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <Avatar className="h-9 w-9">
                    {item.actor?.avatarUrl ? (
                      <AvatarImage src={item.actor.avatarUrl} />
                    ) : null}
                    <AvatarFallback className="text-xs">
                      {initials(item.actor?.name ?? "SYS")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-on-surface">
                      {item.actor?.name ?? "System"}{" "}
                      <span className="font-normal text-on-surface-variant">
                        performed {item.action}
                      </span>
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {item.target ? `on ${item.target} • ` : null}
                      {relativeTime(item.time)}
                    </p>
                  </div>
                  <Badge variant="outline">{item.action.split(".")[0]}</Badge>
                </li>
              ))}
              {data?.activity.length === 0 ? (
                <li className="py-6 text-center text-sm text-on-surface-variant">
                  No recent activity yet.
                </li>
              ) : null}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default DashboardPage;

function KpiCard({
  icon: Icon,
  label,
  value,
  tone,
  loading,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string;
  tone: "primary" | "success" | "warning" | "info";
  loading?: boolean;
}) {
  const toneMap: Record<typeof tone, string> = {
    primary: "bg-primary-fixed/60 text-primary",
    success: "bg-secondary-container/60 text-on-secondary-container",
    warning: "bg-tertiary-fixed/60 text-on-tertiary-fixed-variant",
    info: "bg-primary-fixed/40 text-primary",
  };
  return (
    <Card>
      <CardContent className="flex items-start gap-4 p-5">
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${toneMap[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            {label}
          </p>
          {loading ? (
            <Skeleton className="mt-1 h-7 w-24" />
          ) : (
            <p className="font-headline text-2xl font-extrabold text-on-surface">{value}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AlertRow({
  tone,
  title,
  description,
  cta,
  to,
}: {
  tone: "warning" | "info" | "success";
  title: string;
  description: string;
  cta: string;
  to: string;
}) {
  const toneMap: Record<typeof tone, string> = {
    warning: "border-l-tertiary bg-tertiary-fixed/30",
    info: "border-l-primary bg-primary-fixed/30",
    success: "border-l-secondary bg-secondary-container/30",
  };
  return (
    <div className={`flex items-start gap-3 rounded-r-lg border-l-4 p-3 ${toneMap[tone]}`}>
      <div className="flex-1">
        <p className="text-sm font-semibold text-on-surface">{title}</p>
        <p className="text-xs text-on-surface-variant">{description}</p>
      </div>
      <Button size="sm" variant="ghost" asChild>
        <Link href={to}>
          {cta} <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </Button>
    </div>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l8 3v6c0 5-3.5 9-8 9s-8-4-8-9V6l8-3z" />
    </svg>
  );
}
