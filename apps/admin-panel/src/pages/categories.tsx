import { useState } from "react"; import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"; import { FolderTree, Plus, Pencil, Trash2, Sparkles } from "lucide-react"; import { api } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, Button, Input, Label, Textarea, Switch, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Skeleton, Badge } from "@lms/ui";
import { StatCard } from "./students";
import { ErrorScreen } from "@/components/shell/state-screens";
import { toast } from "sonner";
import { extractMessage } from "@/lib/api";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  iconName: string | null;
  colorHex: string | null;
  trending: boolean;
  courseCount: number;
  studentCount: number;
};

type CategoriesResponse = {
  items: Category[];
  stats: { totalCategories: number; activeCourses: number; totalStudents: number };
};

type Form = {
  id?: string;
  name: string;
  description: string;
  colorHex: string;
  iconName: string;
  trending: boolean;
};

const EMPTY_FORM: Form = {
  name: "",
  description: "",
  colorHex: "#2563EB",
  iconName: "category",
  trending: false,
};

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery<CategoriesResponse>({
    queryKey: ["categories"],
    queryFn: async () => (await api.get<CategoriesResponse>("/admin/categories")).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY_FORM);

  const createMutation = useMutation({
    mutationFn: async (payload: Form) =>
      (await api.post("/admin/categories", payload)).data,
    onSuccess: () => { toast.success("Category created"); setOpen(false); setForm(EMPTY_FORM); void queryClient.invalidateQueries({ queryKey: ["categories"] }); },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: Form) =>
      (await api.patch(`/admin/categories/${payload.id}`, payload)).data,
    onSuccess: () => { toast.success("Category updated"); setOpen(false); setForm(EMPTY_FORM); void queryClient.invalidateQueries({ queryKey: ["categories"] }); },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => (await api.delete(`/admin/categories/${id}`)).data,
    onSuccess: () => { toast.success("Category deleted"); void queryClient.invalidateQueries({ queryKey: ["categories"] }); },
    onError: (err) => toast.error(extractMessage(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Taxonomy"
        title="Categories Management"
        description="Curate course taxonomy, icons and trending flags across the catalog."
        actions={
          <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) setForm(EMPTY_FORM); }}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={() => setForm(EMPTY_FORM)}>
                <Plus className="h-4 w-4" /> New category
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{form.id ? "Edit category" : "Create category"}</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <div className="space-y-1">
                  <Label>Name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Textarea
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Color hex</Label>
                    <Input
                      value={form.colorHex}
                      onChange={(e) => setForm((f) => ({ ...f, colorHex: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Icon name</Label>
                    <Input
                      value={form.iconName}
                      onChange={(e) => setForm((f) => ({ ...f, iconName: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-3">
                  <div>
                    <p className="text-sm font-semibold">Trending</p>
                    <p className="text-xs text-on-surface-variant">Show in trending section</p>
                  </div>
                  <Switch
                    checked={form.trending}
                    onCheckedChange={(checked) => setForm((f) => ({ ...f, trending: Boolean(checked) }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button
                  disabled={createMutation.isPending || updateMutation.isPending}
                  onClick={() =>
                    form.id ? updateMutation.mutate(form) : createMutation.mutate(form)
                  }
                >
                  {form.id ? "Save changes" : "Create"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={FolderTree}
          label="Total categories"
          value={data?.stats.totalCategories.toString()}
          loading={isLoading}
        />
        <StatCard
          icon={Sparkles}
          label="Active courses"
          value={data?.stats.activeCourses.toString()}
          loading={isLoading}
        />
        <StatCard
          icon={Sparkles}
          label="Enrolled students"
          value={data?.stats.totalStudents.toLocaleString()}
          loading={isLoading}
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data?.items.map((cat) => (
            <Card key={cat.id}>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: cat.colorHex ?? "#2563EB" }}
                  >
                    <FolderTree className="h-6 w-6" />
                  </div>
                  {cat.trending ? <Badge variant="warning">Trending</Badge> : null}
                </div>
                <div>
                  <p className="font-headline text-lg font-bold text-on-surface">{cat.name}</p>
                  <p className="line-clamp-2 text-sm text-on-surface-variant">
                    {cat.description ?? "No description provided."}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-surface-container-low p-3 text-center">
                  <div>
                    <p className="font-headline text-base font-bold">{cat.courseCount}</p>
                    <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">
                      Courses
                    </p>
                  </div>
                  <div>
                    <p className="font-headline text-base font-bold">{cat.studentCount}</p>
                    <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">
                      Students
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-on-surface-variant">/{cat.slug}</p>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setForm({
                          id: cat.id,
                          name: cat.name,
                          description: cat.description ?? "",
                          colorHex: cat.colorHex ?? "#2563EB",
                          iconName: cat.iconName ?? "",
                          trending: cat.trending,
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
                        if (confirm(`Delete category "${cat.name}"?`)) {
                          deleteMutation.mutate(cat.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-error" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default CategoriesPage;
