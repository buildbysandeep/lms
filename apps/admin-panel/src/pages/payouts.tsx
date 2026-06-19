import { useState } from "react"; import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"; import {   Wallet, Clock, CheckCircle2, AlertTriangle, Search, PlayCircle, XCircle, } from "lucide-react"; import { api, type ListResponse } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, CardHeader, Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Avatar, AvatarFallback, AvatarImage, Table, TBody, TD, TH, THead, TR, Skeleton } from "@lms/ui";
import { Pagination, StatCard, StatusBadge } from "./students";
import { formatCurrency, initials, relativeTime } from "@/lib/utils";
import { ErrorScreen } from "@/components/shell/state-screens";
import { toast } from "sonner";
import { extractMessage } from "@/lib/api";

type Payout = {
  id: string;
  amountCents: number;
  currency: string;
  method: string;
  status: "PENDING" | "PROCESSING" | "PAID" | "REJECTED";
  requestedAt: string;
  processedAt: string | null;
  teacher: { id: string; name: string; email: string; avatarUrl: string | null };
};

type PayoutsResponse = ListResponse<Payout> & {
  summary: {
    totalPendingCents: number;
    totalProcessingCents: number;
    totalPaidMTDCents: number;
    overdueCount: number;
  };
};

export function PayoutsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery<PayoutsResponse>({
    queryKey: ["payouts", { search, status, page }],
    queryFn: async () =>
      (
        await api.get<PayoutsResponse>("/admin/payouts", {
          params: {
            search: search || undefined,
            status: status === "all" ? undefined : status,
            page,
            pageSize: 15,
          },
        })
      ).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  const approve = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/payouts/${id}/approve`)).data,
    onSuccess: () => { toast.success("Payout approved"); void queryClient.invalidateQueries({ queryKey: ["payouts"] }); },
    onError: (err) => toast.error(extractMessage(err)),
  });
  const markPaid = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/payouts/${id}/mark-paid`)).data,
    onSuccess: () => { toast.success("Payout marked as paid"); void queryClient.invalidateQueries({ queryKey: ["payouts"] }); },
    onError: (err) => toast.error(extractMessage(err)),
  });
  const reject = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/payouts/${id}/reject`)).data,
    onSuccess: () => { toast.success("Payout rejected"); void queryClient.invalidateQueries({ queryKey: ["payouts"] }); },
    onError: (err) => toast.error(extractMessage(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Payouts Management"
        description="Approve pending transfers, monitor in-flight batches and resolve exceptions."
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          icon={Clock}
          label="Pending"
          value={data ? formatCurrency(data.summary.totalPendingCents) : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={PlayCircle}
          label="Processing"
          value={data ? formatCurrency(data.summary.totalProcessingCents) : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={CheckCircle2}
          label="Paid (MTD)"
          value={data ? formatCurrency(data.summary.totalPaidMTDCents) : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={AlertTriangle}
          label="Overdue (>48h)"
          value={data ? data.summary.overdueCount.toString() : undefined}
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
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search teachers..."
                className="pl-9"
              />
            </div>
            <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Teacher</TH>
                <TH>Amount</TH>
                <TH>Method</TH>
                <TH>Status</TH>
                <TH>Requested</TH>
                <TH>Processed</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TR key={i}><TD colSpan={7}><Skeleton className="h-10 w-full" /></TD></TR>
                ))
              ) : data && data.items.length > 0 ? (
                data.items.map((p) => (
                  <TR key={p.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          {p.teacher.avatarUrl ? <AvatarImage src={p.teacher.avatarUrl} /> : null}
                          <AvatarFallback>{initials(p.teacher.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-on-surface">{p.teacher.name}</p>
                          <p className="text-xs text-on-surface-variant">{p.teacher.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD className="font-semibold">{formatCurrency(p.amountCents, p.currency)}</TD>
                    <TD>{p.method.replace("_", " ")}</TD>
                    <TD><StatusBadge status={p.status} /></TD>
                    <TD className="text-sm text-on-surface-variant">
                      {relativeTime(p.requestedAt)}
                    </TD>
                    <TD className="text-sm text-on-surface-variant">
                      {p.processedAt ? relativeTime(p.processedAt) : "—"}
                    </TD>
                    <TD className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {p.status === "PENDING" ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => approve.mutate(p.id)}
                          >
                            <CheckCircle2 className="h-4 w-4" /> Approve
                          </Button>
                        ) : null}
                        {p.status === "PROCESSING" ? (
                          <Button size="sm" onClick={() => markPaid.mutate(p.id)}>
                            <Wallet className="h-4 w-4" /> Mark paid
                          </Button>
                        ) : null}
                        {(p.status === "PENDING" || p.status === "PROCESSING") ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => reject.mutate(p.id)}
                          >
                            <XCircle className="h-4 w-4 text-error" />
                          </Button>
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                ))
              ) : (
                <TR>
                  <TD colSpan={7} className="py-10 text-center text-sm text-on-surface-variant">
                    No payouts match your filters.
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

export default PayoutsPage;
