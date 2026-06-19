import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Save, Trash2 } from "lucide-react";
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
  Switch,
  Textarea,
} from "@lms/ui";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { ImagePicker } from "@/components/media/image-picker";
import { CourseDetailShell } from "@/components/course-detail/shell";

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
    categoryId: string | null;
    learningOutcomes: string[];
    modules: Module[];
  };
};

type Categories = { items: Array<{ id: string; name: string }> };

export function CourseDetailsContent() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const queryClient = useQueryClient();

  const { data } = useQuery<CourseDetail>({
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
    learningOutcomes: [] as string[],
  });
  const hydratedCourseId = useRef<string | null>(null);

  useEffect(() => {
    if (!data?.course) return;
    const c = data.course;
    // Only hydrate from the server when opening a course — not on background refetches,
    // which would wipe an uploaded thumbnail the user hasn't saved yet.
    if (hydratedCourseId.current === c.id) return;
    hydratedCourseId.current = c.id;
    setForm({
      title: c.title,
      subtitle: c.subtitle ?? "",
      tagLine: c.tagLine ?? "",
      description: c.description ?? "",
      thumbnailUrl: c.thumbnailUrl ?? "",
      categoryId: c.categoryId ?? "",
      priceInr: String(Math.round(c.priceCents / 100)),
      learningOutcomes: c.learningOutcomes?.length ? [...c.learningOutcomes] : [""],
    });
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
          learningOutcomes: form.learningOutcomes.map((s) => s.trim()).filter(Boolean).slice(0, 8),
        })
      ).data,
    onSuccess: () => {
      toast.success("Course updated");
      hydratedCourseId.current = null;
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
    mutationFn: async (featured: boolean) =>
      (await api.patch(`/admin/courses/${id}/feature`, { featured })).data,
    onSuccess: () => {
      toast.success("Updated");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const archive = useMutation({
    mutationFn: async () => (await api.post(`/admin/courses/${id}/archive`)).data,
    onSuccess: () => {
      toast.success("Course archived — it remains in the database but is hidden from students");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const unarchive = useMutation({
    mutationFn: async () => (await api.post(`/admin/courses/${id}/unarchive`)).data,
    onSuccess: () => {
      toast.success("Course restored to draft");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const shellProps = {
    onStatusChange: (s: string) => setStatus.mutate(s),
    onFeatureChange: (f: boolean) => feature.mutate(f),
    onArchive: () => archive.mutate(),
    onUnarchive: () => unarchive.mutate(),
    statusPending: setStatus.isPending,
    featurePending: feature.isPending,
    archivePending: archive.isPending || unarchive.isPending,
  };

  if (!data) {
    return (
      <CourseDetailShell {...shellProps}>
        <p className="text-sm text-on-surface-variant">Loading…</p>
      </CourseDetailShell>
    );
  }
  const c = data.course;

  return (
    <CourseDetailShell {...shellProps}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" /> Edit course (admin override)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={form.title}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, title: e.target.value })
              }
            />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Subtitle</Label>
              <Input
                value={form.subtitle}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setForm({ ...form, subtitle: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Tag line</Label>
              <Input
                value={form.tagLine}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setForm({ ...form, tagLine: e.target.value })
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              rows={5}
              value={form.description}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={form.categoryId || "none"}
                onValueChange={(v) => setForm({ ...form, categoryId: v === "none" ? "" : v })}
              >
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
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setForm({ ...form, priceInr: e.target.value })
                }
              />
              <p className="text-xs text-on-surface-variant">Current: {formatCurrency(c.priceCents)}</p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
            <div>
              <p className="font-semibold">Free course</p>
              <p className="text-sm text-on-surface-variant">
                When ON, the price is set to ₹0 and students enroll instantly — no payment gateway
                involved.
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

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>What you&apos;ll learn</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={form.learningOutcomes.length >= 8}
                onClick={() =>
                  setForm({ ...form, learningOutcomes: [...form.learningOutcomes, ""] })
                }
              >
                <Plus className="mr-1 h-3 w-3" /> Add bullet
              </Button>
            </div>
            {form.learningOutcomes.map((bullet, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={bullet}
                  placeholder="e.g. Build responsive layouts with modern CSS"
                  onChange={(e) => {
                    const next = [...form.learningOutcomes];
                    next[index] = e.target.value;
                    setForm({ ...form, learningOutcomes: next });
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setForm({
                      ...form,
                      learningOutcomes: form.learningOutcomes.filter((_, i) => i !== index),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {form.learningOutcomes.length === 0 && (
              <p className="text-sm text-on-surface-variant">
                No learning outcomes — the student course page hides this section.
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              <Save className="mr-2 h-4 w-4" />
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </CourseDetailShell>
  );
}

export default CourseDetailsContent;
