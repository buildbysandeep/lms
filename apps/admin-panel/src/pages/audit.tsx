import { useState } from "react"; import { useQuery } from "@tanstack/react-query"; import { FileClock, Search, Download } from "lucide-react"; import { api, type ListResponse } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, CardHeader, Input, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Avatar, AvatarFallback, AvatarImage, Badge, Table, TBody, TD, TH, THead, TR, Skeleton } from "@lms/ui";
import { Pagination } from "./students";
import { exportToCsv, initials, relativeTime } from "@/lib/utils";
import { ErrorScreen } from "@/components/shell/state-screens";

type AuditLog = {
  id: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  targetName: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string | null; name: string; avatarUrl: string | null; kind: string } | null;
  relativeTime: string;
};

export function AuditPage() {
  const [search, setSearch] = useState("");
  const [actor, setActor] = useState<"all" | "admins" | "users">("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery<ListResponse<AuditLog>>({
    queryKey: ["audit", { search, actor, page }],
    queryFn: async () =>
      (
        await api.get<ListResponse<AuditLog>>("/admin/audit", {
          params: {
            search: search || undefined,
            actor,
            page,
            pageSize: 20,
          },
        })
      ).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Security"
        title="Audit Logs"
        description="Immutable trail of privileged admin events and system changes."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (!data?.items) return;
              exportToCsv("audit-log.csv", data.items.map((a) => ({
                Date: new Date(a.createdAt).toISOString(),
                Action: a.action,
                Actor: a.actor?.name ?? "System",
                "Target Type": a.targetType ?? "",
                "Target Name": a.targetName ?? "",
                IP: a.ipAddress ?? "",
              })));
            }}
          >
            <Download className="h-4 w-4" /> Export .csv
          </Button>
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
                placeholder="Search actions or targets..."
                className="pl-9"
              />
            </div>
            <Select
              value={actor}
              onValueChange={(value) => { setActor(value as typeof actor); setPage(1); }}
            >
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Actor" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actors</SelectItem>
                <SelectItem value="admins">Admin actions</SelectItem>
                <SelectItem value="users">User actions</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Event</TH>
                <TH>Actor</TH>
                <TH>Target</TH>
                <TH>IP Address</TH>
                <TH className="text-right">When</TH>
              </TR>
            </THead>
            <TBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TR key={i}><TD colSpan={5}><Skeleton className="h-10 w-full" /></TD></TR>
                ))
              ) : data && data.items.length > 0 ? (
                data.items.map((log) => (
                  <TR key={log.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                          <FileClock className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-on-surface">{formatAction(log.action)}</p>
                          <Badge variant="outline">{log.action}</Badge>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          {log.actor?.avatarUrl ? <AvatarImage src={log.actor.avatarUrl} /> : null}
                          <AvatarFallback className="text-[10px]">
                            {initials(log.actor?.name ?? "SYS")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{log.actor?.name ?? "System"}</p>
                          <p className="text-[11px] text-on-surface-variant">{log.actor?.kind ?? "SYSTEM"}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <p className="text-sm text-on-surface">{log.targetName ?? "—"}</p>
                      <p className="text-[11px] text-on-surface-variant">{log.targetType ?? ""}</p>
                    </TD>
                    <TD>
                      <code className="rounded bg-surface-container-low px-1.5 py-0.5 text-xs text-on-surface-variant">
                        {log.ipAddress ?? "n/a"}
                      </code>
                    </TD>
                    <TD className="text-right text-sm text-on-surface-variant">
                      {relativeTime(log.createdAt)}
                    </TD>
                  </TR>
                ))
              ) : (
                <TR>
                  <TD colSpan={5} className="py-10 text-center text-sm text-on-surface-variant">
                    No audit events recorded.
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

export default AuditPage;

function formatAction(action: string): string {
  return action
    .split(".")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
