import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Trash2, Plus, Pencil, Send, Eye, MousePointerClick } from "lucide-react";
import { api, type ListResponse } from "@/lib/api";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Pagination, StatCard, StatusBadge } from "./students";
import { relativeTime } from "@/lib/utils";

type Announcement = {
  id: string;
  title: string;
  content: string;
  audience: "ALL" | "STUDENTS" | "TEACHERS";
  priority: "LOW" | "NORMAL" | "HIGH" | "CRITICAL";
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
  scheduledAt: string | null;
  publishedAt: string | null;
  opens: number;
  clicks: number;
  createdAt: string;
};

type AnnouncementsResponse = ListResponse<Announcement> & {
  stats: { totalSent: number; avgReadRate: number };
};

type Form = {
  id?: string;
  title: string;
  content: string;
  audience: "ALL" | "STUDENTS" | "TEACHERS";
  priority: "LOW" | "NORMAL" | "HIGH" | "CRITICAL";
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED";
  scheduledAt: string;
};

const EMPTY_FORM: Form = {
  title: "",
  content: "",
  audience: "ALL",
  priority: "NORMAL",
  status: "PUBLISHED",
  scheduledAt: "",
};

export function AnnouncementsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY_FORM);

  const { data, isLoading } = useQuery<AnnouncementsResponse>({
    queryKey: ["announcements", { status, page }],
    queryFn: async () =>
      (
        await api.get<AnnouncementsResponse>("/admin/announcements", {
          params: {
            status: status === "all" ? undefined : status,
            page,
            pageSize: 10,
          },
        })
      ).data,
  });

  const save = useMutation({
    mutationFn: async (payload: Form) => {
      const body = {
        ...payload,
        scheduledAt: payload.scheduledAt ? new Date(payload.scheduledAt).toISOString() : undefined,
      };
      return payload.id
        ? (await api.patch(`/admin/announcements/${payload.id}`, body)).data
        : (await api.post("/admin/announcements", body)).data;
    },
    onSuccess: () => {
      setOpen(false);
      setForm(EMPTY_FORM);
      void queryClient.invalidateQueries({ queryKey: ["announcements"] });
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => (await api.delete(`/admin/announcements/${id}`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["announcements"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Engagement"
        title="Global Announcements"
        description="Compose platform-wide broadcasts and track delivery performance."
        actions={
          <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) setForm(EMPTY_FORM); }}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={() => setForm(EMPTY_FORM)}>
                <Plus className="h-4 w-4" /> New announcement
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {form.id ? "Edit announcement" : "Compose announcement"}
                </DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <div className="space-y-1">
                  <Label>Title</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Content</Label>
                  <Textarea
                    value={form.content}
                    onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                    className="min-h-[160px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Audience</Label>
                    <Select
                      value={form.audience}
                      onValueChange={(value) =>
                        setForm((f) => ({ ...f, audience: value as Form["audience"] }))
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All users</SelectItem>
                        <SelectItem value="STUDENTS">Students</SelectItem>
                        <SelectItem value="TEACHERS">Teachers</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Priority</Label>
                    <Select
                      value={form.priority}
                      onValueChange={(value) =>
                        setForm((f) => ({ ...f, priority: value as Form["priority"] }))
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LOW">Low</SelectItem>
                        <SelectItem value="NORMAL">Normal</SelectItem>
                        <SelectItem value="HIGH">High</SelectItem>
                        <SelectItem value="CRITICAL">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Mode</Label>
                    <Select
                      value={form.status}
                      onValueChange={(value) =>
                        setForm((f) => ({ ...f, status: value as Form["status"] }))
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PUBLISHED">Publish now</SelectItem>
                        <SelectItem value="SCHEDULED">Schedule</SelectItem>
                        <SelectItem value="DRAFT">Save draft</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {form.status === "SCHEDULED" ? (
                    <div className="space-y-1">
                      <Label>Scheduled at</Label>
                      <Input
                        type="datetime-local"
                        value={form.scheduledAt}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, scheduledAt: e.target.value }))
                        }
                      />
                    </div>
                  ) : null}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button disabled={save.isPending} onClick={() => save.mutate(form)}>
                  <Send className="h-4 w-4" />
                  {form.id ? "Save changes" : "Publish"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={Megaphone}
          label="Total sent"
          value={data?.stats.totalSent.toString()}
          loading={isLoading}
        />
        <StatCard
          icon={Eye}
          label="Avg read rate"
          value={data ? `${data.stats.avgReadRate}%` : undefined}
          loading={isLoading}
        />
        <StatCard
          icon={MousePointerClick}
          label="Active this month"
          value={data ? data.pagination.total.toString() : undefined}
          loading={isLoading}
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)
          ) : data && data.data.length > 0 ? (
            data.data.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-start gap-4 rounded-lg border border-outline-variant/40 bg-surface-container-lowest p-4"
              >
                <div className="flex-1 min-w-[240px]">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <StatusBadge status={a.status} />
                    <Badge variant="outline">{a.audience}</Badge>
                    <Badge variant={a.priority === "CRITICAL" ? "error" : "muted"}>
                      {a.priority}
                    </Badge>
                  </div>
                  <p className="font-headline text-base font-bold text-on-surface">{a.title}</p>
                  <div
                    className="prose mt-1 line-clamp-2 text-sm text-on-surface-variant"
                    dangerouslySetInnerHTML={{ __html: a.content }}
                  />
                  <p className="mt-2 text-xs text-on-surface-variant">
                    {a.publishedAt
                      ? `Published ${relativeTime(a.publishedAt)}`
                      : a.scheduledAt
                        ? `Scheduled for ${new Date(a.scheduledAt).toLocaleString()}`
                        : `Created ${relativeTime(a.createdAt)}`}
                  </p>
                </div>
                <div className="flex items-center gap-6 self-center text-center">
                  <Stat label="Opens" value={a.opens.toLocaleString()} icon={Eye} />
                  <Stat label="Clicks" value={a.clicks.toLocaleString()} icon={MousePointerClick} />
                </div>
                <div className="flex flex-col items-end gap-2 self-start">
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setForm({
                          id: a.id,
                          title: a.title,
                          content: a.content,
                          audience: a.audience,
                          priority: a.priority,
                          status: (a.status === "ARCHIVED" ? "DRAFT" : a.status) as Form["status"],
                          scheduledAt: a.scheduledAt
                            ? new Date(a.scheduledAt).toISOString().slice(0, 16)
                            : "",
                        });
                        setOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("Delete this announcement?")) del.mutate(a.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-error" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="py-8 text-center text-sm text-on-surface-variant">
              No announcements yet.
            </p>
          )}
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

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <Icon className="h-4 w-4 text-on-surface-variant" />
      <p className="font-headline text-base font-bold">{value}</p>
      <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">{label}</p>
    </div>
  );
}
