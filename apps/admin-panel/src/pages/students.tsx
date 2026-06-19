import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Download, Plus, Search, Users, UserPlus, Filter, ArrowUpRight } from "lucide-react";
import { api, type ListResponse } from "@/lib/api";
import { PageHeader } from "@/components/shell/page-header";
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
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@lms/ui";
import { exportToCsv, formatCurrency, initials } from "@/lib/utils";
import { ErrorScreen } from "@/components/shell/state-screens";

type Student = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  status: "ACTIVE" | "PENDING" | "SUSPENDED" | "INVITED";
  enrollmentCount: number;
  totalSpentCents: number;
};

type StudentsResponse = ListResponse<Student> & {
  stats: { verificationQueue: number; monthlyGrowth: number };
};

export function StudentsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery<StudentsResponse>({
    queryKey: ["students", { search, status, page }],
    queryFn: async () => {
      const response = await api.get<StudentsResponse>("/admin/students", {
        params: {
          search: search || undefined,
          status: status === "all" ? undefined : status,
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
        title="Students Directory"
        description="All registered learners, verification state, lifetime spend and engagement."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!data?.items) return;
                exportToCsv("students.csv", data.items.map((s) => ({
                  Name: s.name,
                  Email: s.email,
                  Status: s.status,
                  Enrollments: s.enrollmentCount,
                  "Lifetime Spend": formatCurrency(s.totalSpentCents),
                })));
              }}
            >
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button size="sm">
              <Plus className="h-4 w-4" /> Invite Student
            </Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={Users}
          label="Total Students"
          value={data ? data.pagination.total.toLocaleString() : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={UserPlus}
          label="New last 30 days"
          value={data ? data.stats.monthlyGrowth.toLocaleString() : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={Filter}
          label="Verification queue"
          value={data ? data.stats.verificationQueue.toLocaleString() : undefined}
          loading={isLoading}
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name or email..."
                className="pl-9"
              />
            </div>
            <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="INVITED">Invited</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Student</TH>
                <TH>Status</TH>
                <TH>Enrollments</TH>
                <TH>Lifetime spend</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TR key={i}>
                    <TD colSpan={5}>
                      <Skeleton className="h-10 w-full" />
                    </TD>
                  </TR>
                ))
              ) : data && data.items.length > 0 ? (
                data.items.map((student) => (
                  <TR key={student.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          {student.avatarUrl ? <AvatarImage src={student.avatarUrl} /> : null}
                          <AvatarFallback>{initials(student.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <Link
                            href={`/students/${student.id}`}
                            className="font-semibold text-on-surface hover:text-primary"
                          >
                            {student.name}
                          </Link>
                          <p className="text-xs text-on-surface-variant">{student.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <StatusBadge status={student.status} />
                    </TD>
                    <TD>{student.enrollmentCount}</TD>
                    <TD className="font-semibold text-on-surface">
                      {formatCurrency(student.totalSpentCents)}
                    </TD>
                    <TD className="text-right">
                      <Button size="sm" variant="ghost" asChild>
                        <Link href={`/students/${student.id}`}>
                          View <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </TD>
                  </TR>
                ))
              ) : (
                <TR>
                  <TD colSpan={5} className="py-10 text-center text-sm text-on-surface-variant">
                    No students match your filters.
                  </TD>
                </TR>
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

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: "success" | "warning" | "error" | "muted" | "outline" }> = {
    ACTIVE: { label: "Active", variant: "success" },
    PENDING: { label: "Pending", variant: "warning" },
    SUSPENDED: { label: "Suspended", variant: "error" },
    INVITED: { label: "Invited", variant: "muted" },
    VERIFIED: { label: "Verified", variant: "success" },
    REJECTED: { label: "Rejected", variant: "error" },
    PUBLISHED: { label: "Published", variant: "success" },
    DRAFT: { label: "Draft", variant: "muted" },
    HIDDEN: { label: "Hidden", variant: "outline" },
    PENDING_REVIEW: { label: "Pending", variant: "warning" },
    PAID: { label: "Paid", variant: "success" },
    PROCESSING: { label: "Processing", variant: "warning" },
    SCHEDULED: { label: "Scheduled", variant: "warning" },
    ARCHIVED: { label: "Archived", variant: "outline" },
    URGENT: { label: "Urgent", variant: "error" },
    NORMAL: { label: "Normal", variant: "muted" },
    FLAGGED: { label: "Flagged", variant: "error" },
    REVIEW: { label: "Review", variant: "warning" },
    OK: { label: "OK", variant: "success" },
  };
  const meta = map[status] ?? { label: status, variant: "muted" };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function StatCard({
  icon: Icon,
  label,
  value,
  loading,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-fixed text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            {label}
          </p>
          {loading ? (
            <Skeleton className="mt-1 h-6 w-20" />
          ) : (
            <p className="font-headline text-xl font-extrabold text-on-surface">{value ?? "—"}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function Pagination({
  page,
  total,
  pageSize,
  onChange,
}: {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between border-t border-outline-variant/40 px-4 py-3 text-sm">
      <p className="text-on-surface-variant">
        Showing{" "}
        <span className="font-semibold text-on-surface">
          {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}
        </span>{" "}
        of <span className="font-semibold text-on-surface">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </Button>
        <p className="text-xs text-on-surface-variant">
          Page {page} of {totalPages}
        </p>
        <Button
          size="sm"
          variant="outline"
          disabled={page === totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export default StudentsPage;
