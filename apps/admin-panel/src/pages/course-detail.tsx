import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  Layers,
  Rocket,
  Save,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@lms/ui";
import { toast } from "sonner";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { ImagePicker } from "@/components/media/image-picker";
import { CurriculumBuilder } from "@/components/curriculum/builder";
import { StatusBadge } from "./students";

type Lesson = { id: string; title: string; lessonType: string; durationMins: number; isPublished: boolean };
type Module = { id: string; title: string; order: number; lessons: Lesson[] };

type CourseDetail = {
  course: {
    id: string;
    title: string;
    subtitle: string | null;
    tagLine: string | null;
    description: string | null;
    thumbnailUrl: string | null;
    priceCents: number;
    status: string;
    compliance: string;
    level: string;
    language: string;
    isFeatured: boolean;
    totalModules: number;
    totalHours: number;
    totalStudents: number;
    avgRating: number;
    totalReviews: number;
    categoryId: string | null;
    category: { id: string; name: string } | null;
    instructor: { user: { name: string; email: string; avatarUrl: string | null } };
    modules: Module[];
  };
};

type Categories = { items: Array<{ id: string; name: string }> };

const STATUS_CHIPS: Record<string, string> = {
  PUBLISHED: "bg-secondary/10 text-secondary",
  DRAFT: "bg-surface-container-high text-on-surface-variant",
  PENDING_REVIEW: "bg-tertiary/10 text-tertiary",
  REJECTED: "bg-error-container/60 text-on-error-container",
  HIDDEN: "bg-surface-container-high text-on-surface-variant",
};

export function CourseDetailPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<CourseDetail>({
    queryKey: ["admin-course", id],
    queryFn: async () => (await api.get<CourseDetail>(`/admin/courses/${id}`)).data,
    enabled: Boolean(id),
  });

  const { data: cats } = useQuery<Categories>({
    queryKey: ["admin-categories"],
    queryFn: async () => (await api.get<Categories>("/admin/categories")).data,
  });

  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    tagLine: "",
    description: "",
    thumbnailUrl: "",
    categoryId: "",
    priceInr: "0",
  });

  useEffect(() => {
    if (data?.course) {
      const c = data.course;
      setForm({
        title: c.title,
        subtitle: c.subtitle ?? "",
        tagLine: c.tagLine ?? "",
        description: c.description ?? "",
        thumbnailUrl: c.thumbnailUrl ?? "",
        categoryId: c.categoryId ?? "",
        priceInr: String(Math.round(c.priceCents / 100)),
      });
    }
  }, [data]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-course", id] });
    queryClient.invalidateQueries({ queryKey: ["courses"] });
  };

  const save = useMutation({
    mutationFn: async () =>
      (
        await api.patch(`/admin/courses/${id}`, {
          title: form.title.trim(),
          subtitle: form.subtitle.trim() || null,
          tagLine: form.tagLine.trim() || null,
          description: form.description.trim() || null,
          thumbnailUrl: form.thumbnailUrl.trim() || null,
          categoryId: form.categoryId || null,
          priceCents: Math.round(Number(form.priceInr || 0) * 100),
        })
      ).data,
    onSuccess: () => {
      toast.success("Course updated");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  const setStatus = useMutation({
    mutationFn: async (status: string) => (await api.patch(`/admin/courses/${id}/status`, { status })).data,
    onSuccess: () => {
      toast.success("Status updated");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const feature = useMutation({
    mutationFn: async (featured: boolean) => (await api.patch(`/admin/courses/${id}/feature`, { featured })).data,
    onSuccess: () => {
      toast.success("Updated");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  const c = data.course;
  const totalLessons = c.modules.reduce((s, m) => s + m.lessons.length, 0);

  return (
    <div className="space-y-6">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>

      {/* Header card — mirrors the teacher course header */}
      <div className="surface-card flex flex-col gap-6 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-5">
          <div className="h-24 w-40 shrink-0 overflow-hidden rounded-lg bg-surface-container-high">
            {c.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.thumbnailUrl} alt={c.title} className="h-full w-full object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_CHIPS[c.status] ?? STATUS_CHIPS.DRAFT}`}>
                {c.status.replace("_", " ")}
              </span>
              <StatusBadge status={c.compliance} />
              <span className="text-xs font-bold text-on-surface">{formatCurrency(c.priceCents)}</span>
            </div>
            <h1 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">{c.title}</h1>
            {c.subtitle && <p className="mt-1 text-sm text-on-surface-variant">{c.subtitle}</p>}
            <p className="mt-1 text-xs text-on-surface-variant">
              By {c.instructor.user.name} · {c.instructor.user.email}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-on-surface-variant">
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-tertiary text-tertiary" />
                {c.avgRating.toFixed(2)} ({c.totalReviews} reviews)
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" /> {formatNumber(c.totalStudents)} students
              </span>
              <span className="flex items-center gap-1">
                <Layers className="h-3 w-3" /> {c.totalModules} modules · {totalLessons} lessons
              </span>
            </div>
          </div>
        </div>

        {/* Admin status actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={c.isFeatured ? "secondary" : "outline"}
            onClick={() => feature.mutate(!c.isFeatured)}
            disabled={feature.isPending}
          >
            <Sparkles className="mr-1 h-4 w-4" /> {c.isFeatured ? "Featured" : "Feature"}
          </Button>
          {c.status !== "PUBLISHED" ? (
            <Button size="sm" onClick={() => setStatus.mutate("PUBLISHED")} disabled={setStatus.isPending}>
              <Rocket className="mr-1 h-4 w-4" /> Publish
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setStatus.mutate("HIDDEN")} disabled={setStatus.isPending}>
              <EyeOff className="mr-1 h-4 w-4" /> Hide
            </Button>
          )}
          {c.status === "HIDDEN" && (
            <Button size="sm" variant="outline" onClick={() => setStatus.mutate("PUBLISHED")} disabled={setStatus.isPending}>
              <Eye className="mr-1 h-4 w-4" /> Unhide
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
        </TabsList>

        {/* DETAILS — edit form (admin can edit content + price) */}
        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" /> Edit course (admin override)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={form.title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Subtitle</Label>
                  <Input value={form.subtitle} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, subtitle: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Tag line</Label>
                  <Input value={form.tagLine} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, tagLine: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  rows={5}
                  value={form.description}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={form.categoryId || "none"} onValueChange={(v) => setForm({ ...form, categoryId: v === "none" ? "" : v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Uncategorized" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Uncategorized</SelectItem>
                      {cats?.items.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Price (₹ INR)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.priceInr}
                    disabled={Number(form.priceInr) === 0}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, priceInr: e.target.value })}
                  />
                  <p className="text-xs text-on-surface-variant">Current: {formatCurrency(c.priceCents)}</p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
                <div>
                  <p className="font-semibold">Free course</p>
                  <p className="text-sm text-on-surface-variant">
                    When ON, the price is set to ₹0 and students enroll instantly — no payment
                    gateway involved.
                  </p>
                </div>
                <Switch
                  checked={Number(form.priceInr) === 0}
                  onCheckedChange={(checked) =>
                    setForm({
                      ...form,
                      priceInr: checked ? "0" : String(Math.round((c.priceCents || 49900) / 100) || 499),
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Thumbnail</Label>
                <ImagePicker
                  value={form.thumbnailUrl || null}
                  onChange={(url) => setForm({ ...form, thumbnailUrl: url ?? "" })}
                  label="Thumbnail"
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={() => save.mutate()} disabled={save.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {save.isPending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CURRICULUM — read-only outline */}
        <TabsContent value="curriculum">
          <CurriculumBuilder courseId={c.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default CourseDetailPage;
