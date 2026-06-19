import { useState } from "react"; import { useQuery } from "@tanstack/react-query"; import Link from "next/link"; import { Download, Plus, Search, ArrowUpRight } from "lucide-react"; import { api, type ListResponse } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, CardHeader, Input, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Avatar, AvatarFallback, AvatarImage, Table, TBody, TD, TH, THead, TR, Skeleton } from "@lms/ui";
import { Pagination, StatusBadge } from "./students";
import { exportToCsv, formatCurrency, initials } from "@/lib/utils";
import { ErrorScreen } from "@/components/shell/state-screens";

type Teacher = {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  verificationStatus: "VERIFIED" | "PENDING" | "REJECTED";
  courseCount: number;
  sharePercent: number;
  totalEarningsCents: number;
  monthlyGrowthPct: number;
};

export function TeachersPage() {
  const [search, setSearch] = useState("");
  const [verification, setVerification] = useState<string>("all");
  const [sort, setSort] = useState<"earnings" | "activity" | "courses">("earnings");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery<ListResponse<Teacher>>({
    queryKey: ["teachers", { search, verification, sort, page }],
    queryFn: async () => {
      const response = await api.get<ListResponse<Teacher>>("/admin/teachers", {
        params: {
          search: search || undefined,
          verification: verification === "all" ? undefined : verification,
          sort,
          page,
          pageSize: 15,
        },
      });
      return response.data;
    },
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Teachers Directory"
        description="Verified instructors, revenue share agreements and monthly performance."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!data?.items) return;
                exportToCsv("teachers.csv", data.items.map((t) => ({
                  Name: t.name,
                  Email: t.email,
                  Verification: t.verificationStatus,
                  Courses: t.courseCount,
                  "Share %": t.sharePercent,
                  "Total Earnings": formatCurrency(t.totalEarningsCents),
                })));
              }}
            >
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button size="sm">
              <Plus className="h-4 w-4" /> Invite Teacher
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search instructors..."
                className="pl-9"
              />
            </div>
            <Select
              value={verification}
              onValueChange={(value) => { setVerification(value); setPage(1); }}
            >
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Verification" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All verifications</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(value) => setSort(value as typeof sort)}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Sort by" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="earnings">Top earners</SelectItem>
                <SelectItem value="courses">Most courses</SelectItem>
                <SelectItem value="activity">Recent activity</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Instructor</TH>
                <TH>Verification</TH>
                <TH>Courses</TH>
                <TH>Share %</TH>
                <TH>Lifetime Earnings</TH>
                <TH>Growth</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TR key={i}><TD colSpan={7}><Skeleton className="h-10 w-full" /></TD></TR>
                ))
              ) : data && data.items.length > 0 ? (
                data.items.map((t) => (
                  <TR key={t.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          {t.avatarUrl ? <AvatarImage src={t.avatarUrl} /> : null}
                          <AvatarFallback>{initials(t.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <Link
                            href={`/teachers/${t.id}`}
                            className="font-semibold text-on-surface hover:text-primary"
                          >
                            {t.name}
                          </Link>
                          <p className="text-xs text-on-surface-variant">{t.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD><StatusBadge status={t.verificationStatus} /></TD>
                    <TD>{t.courseCount}</TD>
                    <TD>{t.sharePercent}%</TD>
                    <TD className="font-semibold">{formatCurrency(t.totalEarningsCents)}</TD>
                    <TD className={t.monthlyGrowthPct >= 0 ? "text-secondary" : "text-error"}>
                      {t.monthlyGrowthPct >= 0 ? "+" : ""}
                      {t.monthlyGrowthPct}%
                    </TD>
                    <TD className="text-right">
                      <Button size="sm" variant="ghost" asChild>
                        <Link href={`/teachers/${t.id}`}>
                          View <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </TD>
                  </TR>
                ))
              ) : (
                <TR><TD colSpan={7} className="py-10 text-center text-sm text-on-surface-variant">No teachers found.</TD></TR>
              )}
            </TBody>
          </Table>
          {data ? (
            <Pagination
              page={page}
              total={data.pagination.total}
              pageSize={data.pagination.pageSize}
              onChange={setPage}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export default TeachersPage;
