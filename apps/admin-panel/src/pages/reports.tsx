import { useQuery } from "@tanstack/react-query"; import {   Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as ReTooltip, XAxis, YAxis, } from "recharts"; import { Download, TrendingUp, Sparkles, UserPlus, Target } from "lucide-react"; import { api } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, CardHeader, CardTitle, Button, Skeleton, Avatar, AvatarFallback, AvatarImage } from "@lms/ui";
import { formatCurrency, initials } from "@/lib/utils";
import { StatCard } from "./students";
import { ErrorScreen } from "@/components/shell/state-screens";

type ReportsData = {
  revenue: {
    monthly: Array<{ label: string; amountCents: number }>;
    currentMonthCents: number;
    growthPct: number;
  };
  signups: { totalThisMonth: number; standardTier: number; proTier: number };
  efficiency: number;
  topCourses: Array<{
    id: string;
    title: string;
    totalStudents: number;
    avgRating: number;
    category: string | null;
    instructor: { name: string; avatarUrl: string | null };
  }>;
};

const TIER_COLORS = ["#2563eb", "#10b981"];

export function ReportsPage() {
  const { data, isLoading, isError, refetch } = useQuery<ReportsData>({
    queryKey: ["reports"],
    queryFn: async () => (await api.get<ReportsData>("/admin/reports")).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  const tierData = data
    ? [
        { name: "Standard", value: data.signups.standardTier },
        { name: "Pro", value: data.signups.proTier },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Platform Reports"
        description="High-level performance, revenue trajectory and engagement metrics."
        actions={
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Download className="h-4 w-4" /> Export PDF
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          icon={TrendingUp}
          label="Revenue (month)"
          value={data ? formatCurrency(data.revenue.currentMonthCents) : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={Sparkles}
          label="Growth vs prior"
          value={data ? `${data.revenue.growthPct >= 0 ? "+" : ""}${data.revenue.growthPct}%` : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={UserPlus}
          label="New signups"
          value={data ? data.signups.totalThisMonth.toString() : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={Target}
          label="Completion rate"
          value={data ? `${data.efficiency}%` : undefined}
          loading={isLoading}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Monthly revenue</CardTitle>
            <p className="text-sm text-on-surface-variant">Trailing 12 months, INR</p>
          </CardHeader>
          <CardContent className="h-80 p-0">
            {data ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.revenue.monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d9e3f4" vertical={false} />
                  <XAxis dataKey="label" stroke="#434655" fontSize={12} />
                  <YAxis
                    stroke="#434655"
                    fontSize={12}
                    tickFormatter={(value) => formatCurrency(value)}
                  />
                  <ReTooltip
                    formatter={(value) => formatCurrency(Number(value))}
                    contentStyle={{
                      background: "#ffffff",
                      borderRadius: 12,
                      border: "1px solid #c3c6d7",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="amountCents" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Skeleton className="h-full w-full" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>New signups breakdown</CardTitle>
            <p className="text-sm text-on-surface-variant">Free vs Pro tier this month</p>
          </CardHeader>
          <CardContent className="flex h-80 items-center justify-center p-0">
            {data ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tierData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="name"
                  >
                    {tierData.map((_, idx) => (
                      <Cell key={idx} fill={TIER_COLORS[idx]} />
                    ))}
                  </Pie>
                  <ReTooltip
                    contentStyle={{
                      background: "#ffffff",
                      borderRadius: 12,
                      border: "1px solid #c3c6d7",
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Skeleton className="h-56 w-56 rounded-full" />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top performing courses</CardTitle>
          <p className="text-sm text-on-surface-variant">
            Highest engagement across published catalog
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y divide-outline-variant/40">
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <li key={i} className="px-5 py-4">
                    <Skeleton className="h-10 w-full" />
                  </li>
                ))
              : data?.topCourses.map((c, idx) => (
                  <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-fixed font-headline text-sm font-bold text-primary">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-on-surface">{c.title}</p>
                      <p className="text-xs text-on-surface-variant">
                        {c.category ?? "Uncategorized"} • {c.totalStudents.toLocaleString()}{" "}
                        learners • {c.avgRating.toFixed(2)}★
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        {c.instructor.avatarUrl ? (
                          <AvatarImage src={c.instructor.avatarUrl} />
                        ) : null}
                        <AvatarFallback className="text-[10px]">
                          {initials(c.instructor.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-on-surface-variant">
                        {c.instructor.name}
                      </span>
                    </div>
                  </li>
                ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

export default ReportsPage;
