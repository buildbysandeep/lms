import { useState, useEffect } from "react"; import Link from "next/link"; import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"; import { useRouter } from "next/router"; import {   BookOpen, Flag, Search, Star, Sparkles, EyeOff, Eye, Pencil, Archive, Download, } from "lucide-react"; import { api, type ListResponse } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, CardHeader, Button, Input, Avatar, AvatarFallback, AvatarImage, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TBody, TD, TH, THead, TR, Skeleton } from "@lms/ui";
import { Pagination, StatCard, StatusBadge } from "./students";
import { initials } from "@/lib/utils";
import { ErrorScreen } from "@/components/shell/state-screens";

type CourseRow = {
  id: string;
  title: string;
  status: string;
  priority: string;
  compliance: string;
  isFeatured: boolean;
  totalModules: number;
  totalHours: number;
  totalStudents: number;
  flagsCount: number;
  category: { id: string; name: string } | null;
  instructor: { id: string; name: string; avatarUrl: string | null };
};

type CoursesResponse = ListResponse<CourseRow> & {
  summary: { published: number; featured: number; flagged: number; pendingUpdate: number };
};

export function CoursesPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState("");
  useEffect(() => {
    const s = router.query.search;
    if (typeof s === "string" && s) setSearch(s);
  }, [router.query.search]);
  const [status, setStatus] = useState("all");
  const [compliance, setCompliance] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery<CoursesResponse>({
    queryKey: ["courses", { search, status, compliance, page }],
    queryFn: async () =>
      (
        await api.get<CoursesResponse>("/admin/courses", {
          params: {
            search: search || undefined,
            status: status === "all" ? undefined : status,
            compliance: compliance === "all" ? undefined : compliance,
            page,
            pageSize: 15,
          },
        })
      ).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  const setStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      (await api.patch(`/admin/courses/${id}/status`, { status })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }),
  });

  const featureMutation = useMutation({
    mutationFn: async ({ id, featured }: { id: string; featured: boolean }) =>
      (await api.patch(`/admin/courses/${id}/feature`, { featured })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }),
  });

  const archiveMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/courses/${id}/archive`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }),
  });

  const unarchiveMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/courses/${id}/unarchive`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Course Control & Oversight"
        description="Manage the full catalog. Feature, hide, or remove courses across categories."
        actions={
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4" /> Export
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard icon={BookOpen} label="Published" value={data?.summary.published.toString()} loading={isLoading} />
        <StatCard icon={Star} label="Featured" value={data?.summary.featured.toString()} loading={isLoading} />
        <StatCard icon={Flag} label="Flagged" value={data?.summary.flagged.toString()} loading={isLoading} />
        <StatCard
          icon={EyeOff}
          label="Pending update"
          value={data?.summary.pendingUpdate.toString()}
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
                placeholder="Search courses..."
                className="pl-9"
              />
            </div>
            <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="PENDING_REVIEW">Pending review</SelectItem>
                <SelectItem value="HIDDEN">Hidden</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Select value={compliance} onValueChange={(value) => { setCompliance(value); setPage(1); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Compliance" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All compliance</SelectItem>
                <SelectItem value="OK">OK</SelectItem>
                <SelectItem value="REVIEW">In review</SelectItem>
                <SelectItem value="FLAGGED">Flagged</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Course</TH>
                <TH>Instructor</TH>
                <TH>Status</TH>
                <TH>Compliance</TH>
                <TH>Students</TH>
                <TH>Featured</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TR key={i}><TD colSpan={7}><Skeleton className="h-10 w-full" /></TD></TR>
                ))
              ) : data && data.items.length > 0 ? (
                data.items.map((course) => (
                  <TR key={course.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <div>
                          <Link
                            href={`/courses/${course.id}`}
                            className="font-semibold text-on-surface hover:text-primary hover:underline"
                          >
                            {course.title}
                          </Link>
                          <p className="text-xs text-on-surface-variant">
                            {course.category?.name ?? "Uncategorized"} • {course.totalModules} modules
                          </p>
                        </div>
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
                        <span className="text-sm">{course.instructor.name}</span>
                      </div>
                    </TD>
                    <TD><StatusBadge status={course.status} /></TD>
                    <TD><StatusBadge status={course.compliance} /></TD>
                    <TD>{course.totalStudents.toLocaleString()}</TD>
                    <TD>
                      <Button
                        size="sm"
                        variant={course.isFeatured ? "secondary" : "ghost"}
                        onClick={() =>
                          featureMutation.mutate({ id: course.id, featured: !course.isFeatured })
                        }
                      >
                        <Sparkles className="h-4 w-4" />
                        {course.isFeatured ? "Featured" : "Feature"}
                      </Button>
                    </TD>
                    <TD className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" asChild>
                          <Link href={`/courses/${course.id}`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                        {course.status === "ARCHIVED" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Restore to draft"
                            onClick={() => unarchiveMutation.mutate(course.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        ) : course.status === "HIDDEN" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setStatusMutation.mutate({ id: course.id, status: "PUBLISHED" })
                            }
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setStatusMutation.mutate({ id: course.id, status: "HIDDEN" })
                            }
                          >
                            <EyeOff className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          title="Archive course"
                          disabled={course.status === "ARCHIVED"}
                          onClick={() => {
                            if (
                              confirm(
                                `Archive "${course.title}"? It will be hidden from students but kept in the database.`,
                              )
                            ) {
                              archiveMutation.mutate(course.id);
                            }
                          }}
                        >
                          <Archive className="h-4 w-4 text-on-surface-variant" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))
              ) : (
                <TR>
                  <TD colSpan={7} className="py-10 text-center text-sm text-on-surface-variant">
                    No courses match your filters.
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

export default CoursesPage;
