import { useState } from "react"; import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"; import {   Clock, CheckCircle2, XCircle, Eye, ClipboardList, AlertTriangle, Trash2, } from "lucide-react"; import Link from "next/link"; import { api, type ListResponse } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, CardHeader, Button, Badge, Avatar, AvatarFallback, AvatarImage, Table, TBody, TD, TH, THead, TR, Skeleton, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, Textarea } from "@lms/ui";
import { StatCard } from "./students";
import { initials, relativeTime } from "@/lib/utils";
import { ErrorScreen } from "@/components/shell/state-screens";
import { toast } from "sonner";
import { extractMessage } from "@/lib/api";

type ApprovalCourse = {
  id: string;
  title: string;
  iconName: string | null;
  totalModules: number;
  totalHours: number;
  submittedAt: string;
  category: { id: string; name: string } | null;
  instructor: { name: string; avatarUrl: string | null; contributorTier: string | null };
  priority: "URGENT" | "NORMAL";
};

type ApprovalsResponse = ListResponse<ApprovalCourse> & {
  insights: { avgTurnaroundDays: number; slaTargetDays: number; overdueCount: number };
};

type DeletionRequest = {
  id: string;
  title: string;
  status: string;
  deletionRequestedAt: string;
  totalStudents: number;
  category: { id: string; name: string } | null;
  instructor: { name: string; email: string; avatarUrl: string | null };
};

export function ApprovalsPage() {
  const queryClient = useQueryClient();
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [rejectingDeletionId, setRejectingDeletionId] = useState<string | null>(null);
  const [deletionReason, setDeletionReason] = useState("");

  const { data, isLoading, isError, refetch } = useQuery<ApprovalsResponse>({
    queryKey: ["approvals"],
    queryFn: async () =>
      (await api.get<ApprovalsResponse>("/admin/approvals", { params: { pageSize: 25 } })).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  const { data: deletions, isLoading: deletionsLoading } = useQuery<ListResponse<DeletionRequest>>({
    queryKey: ["approvals-deletions"],
    queryFn: async () =>
      (await api.get<ListResponse<DeletionRequest>>("/admin/approvals/deletions", { params: { pageSize: 25 } }))
        .data,
  });

  const approve = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/approvals/${id}/approve`)).data,
    onSuccess: () => { toast.success("Course approved"); void queryClient.invalidateQueries({ queryKey: ["approvals"] }); },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const reject = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) =>
      (await api.post(`/admin/approvals/${id}/reject`, { reason })).data,
    onSuccess: () => {
      toast.success("Course rejected");
      setRejectingId(null);
      setReason("");
      void queryClient.invalidateQueries({ queryKey: ["approvals"] });
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const approveDeletion = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/approvals/deletions/${id}/approve`)).data,
    onSuccess: () => {
      toast.success("Deletion approved");
      void queryClient.invalidateQueries({ queryKey: ["approvals-deletions"] });
      void queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const rejectDeletion = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) =>
      (await api.post(`/admin/approvals/deletions/${id}/reject`, { reason })).data,
    onSuccess: () => {
      toast.success("Deletion rejected");
      setRejectingDeletionId(null);
      setDeletionReason("");
      void queryClient.invalidateQueries({ queryKey: ["approvals-deletions"] });
      void queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content moderation"
        title="Course Approvals Queue"
        description="Review freshly submitted courses and enforce platform content standards."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={ClipboardList}
          label="Queue size"
          value={data ? data.pagination.total.toString() : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={Clock}
          label="Avg turnaround"
          value={data ? `${data.insights.avgTurnaroundDays}d` : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={AlertTriangle}
          label="Overdue (>48h)"
          value={data ? data.insights.overdueCount.toString() : undefined}
          loading={isLoading}
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-headline text-lg font-bold text-on-surface">Pending review</p>
              <p className="text-sm text-on-surface-variant">
                SLA target: {data?.insights.slaTargetDays ?? 2} days
              </p>
            </div>
            <Badge variant="warning">
              <Clock className="h-3.5 w-3.5" /> Oldest first
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Course</TH>
                <TH>Instructor</TH>
                <TH>Submitted</TH>
                <TH>Category</TH>
                <TH>Priority</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TR key={i}><TD colSpan={6}><Skeleton className="h-10 w-full" /></TD></TR>
                ))
              ) : data && data.items.length > 0 ? (
                data.items.map((course) => (
                  <TR key={course.id}>
                    <TD>
                      <div>
                        <p className="font-semibold text-on-surface">{course.title}</p>
                        <p className="text-xs text-on-surface-variant">
                          {course.totalModules} modules • {course.totalHours} hrs
                        </p>
                      </div>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          {course.instructor.avatarUrl ? (
                            <AvatarImage src={course.instructor.avatarUrl} />
                          ) : null}
                          <AvatarFallback className="text-[10px]">
                            {initials(course.instructor.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{course.instructor.name}</p>
                          <p className="text-[11px] text-on-surface-variant">
                            {course.instructor.contributorTier ?? "Contributor"}
                          </p>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-sm text-on-surface-variant">
                      {relativeTime(course.submittedAt)}
                    </TD>
                    <TD>
                      {course.category ? (
                        <Badge variant="outline">{course.category.name}</Badge>
                      ) : (
                        "—"
                      )}
                    </TD>
                    <TD>
                      <Badge variant={course.priority === "URGENT" ? "error" : "muted"}>
                        {course.priority}
                      </Badge>
                    </TD>
                    <TD className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" asChild>
                          <Link href={`/courses/${course.id}`}>
                            <Eye className="h-4 w-4" /> Preview
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => approve.mutate(course.id)}
                          disabled={approve.isPending}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setRejectingId(course.id)}
                        >
                          <XCircle className="h-4 w-4" /> Reject
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))
              ) : (
                <TR>
                  <TD colSpan={6} className="py-10 text-center text-sm text-on-surface-variant">
                    The approval queue is empty. Great work!
                  </TD>
                </TR>
              )}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-headline text-lg font-bold text-on-surface">Deletion requests</p>
              <p className="text-sm text-on-surface-variant">
                Teachers request removal here — approve to archive the course (data is kept).
              </p>
            </div>
            <Badge variant="error">
              <Trash2 className="h-3.5 w-3.5" /> {deletions?.pagination.total ?? 0} pending
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Course</TH>
                <TH>Instructor</TH>
                <TH>Requested</TH>
                <TH>Students</TH>
                <TH>Status</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {deletionsLoading ? (
                Array.from({ length: 2 }).map((_, i) => (
                  <TR key={i}>
                    <TD colSpan={6}>
                      <Skeleton className="h-10 w-full" />
                    </TD>
                  </TR>
                ))
              ) : deletions && deletions.items.length > 0 ? (
                deletions.items.map((course) => (
                  <TR key={course.id}>
                    <TD>
                      <Link href={`/courses/${course.id}`} className="font-semibold text-primary hover:underline">
                        {course.title}
                      </Link>
                    </TD>
                    <TD>
                      <div>
                        <p className="text-sm font-medium">{course.instructor.name}</p>
                        <p className="text-[11px] text-on-surface-variant">{course.instructor.email}</p>
                      </div>
                    </TD>
                    <TD className="text-sm text-on-surface-variant">
                      {relativeTime(course.deletionRequestedAt)}
                    </TD>
                    <TD className="text-sm">{course.totalStudents}</TD>
                    <TD>
                      <Badge variant="outline">{course.status.replace("_", " ")}</Badge>
                    </TD>
                    <TD className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => approveDeletion.mutate(course.id)}
                          disabled={approveDeletion.isPending}
                        >
                          <Trash2 className="h-4 w-4" /> Archive
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRejectingDeletionId(course.id)}
                        >
                          <XCircle className="h-4 w-4" /> Deny
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))
              ) : (
                <TR>
                  <TD colSpan={6} className="py-10 text-center text-sm text-on-surface-variant">
                    No pending deletion requests.
                  </TD>
                </TR>
              )}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(rejectingId)} onOpenChange={(open) => !open && setRejectingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject course</DialogTitle>
            <DialogDescription>
              Provide the instructor with feedback so they can resubmit.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional reason..."
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectingId(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={reject.isPending}
              onClick={() =>
                rejectingId ? reject.mutate({ id: rejectingId, reason }) : undefined
              }
            >
              Confirm rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rejectingDeletionId)} onOpenChange={(open) => !open && setRejectingDeletionId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deny deletion request</DialogTitle>
            <DialogDescription>
              The course will remain active. You can optionally note why deletion was denied.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={deletionReason}
            onChange={(e) => setDeletionReason(e.target.value)}
            placeholder="Optional reason for the instructor..."
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectingDeletionId(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              disabled={rejectDeletion.isPending}
              onClick={() =>
                rejectingDeletionId
                  ? rejectDeletion.mutate({ id: rejectingDeletionId, reason: deletionReason })
                  : undefined
              }
            >
              Keep course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ApprovalsPage;
