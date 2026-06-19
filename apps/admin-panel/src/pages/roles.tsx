import { useEffect, useMemo, useState } from "react"; import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"; import { Key, ShieldCheck, Users, Save, Plus } from "lucide-react"; import { api } from "@/lib/api"; import { PageHeader } from "@/components/shell/page-header"; import { Card, CardContent, CardHeader, Button, Checkbox, Skeleton, Input, Label, Textarea, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Badge } from "@lms/ui";
import { cn } from "@/lib/utils";
import { ErrorScreen } from "@/components/shell/state-screens";
import { toast } from "sonner";
import { extractMessage } from "@/lib/api";

type Role = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  color: string | null;
  iconName: string | null;
  isSystem: boolean;
  userCount: number;
  permissionKeys: string[];
};

type Permission = {
  id: string;
  key: string;
  label: string;
  description: string | null;
  category: string;
};

type RolesResponse = { roles: Role[]; permissions: Permission[] };

export function RolesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery<RolesResponse>({
    queryKey: ["roles"],
    queryFn: async () => (await api.get<RolesResponse>("/admin/roles")).data,
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  const [dirty, setDirty] = useState<Record<string, Set<string>>>({});
  const [creating, setCreating] = useState(false);
  const [newRole, setNewRole] = useState({ name: "", slug: "", description: "", color: "#2563EB" });

  useEffect(() => {
    if (!data) return;
    setDirty(
      Object.fromEntries(data.roles.map((r) => [r.id, new Set(r.permissionKeys)])),
    );
  }, [data]);

  const hasChanges = useMemo(() => {
    if (!data) return false;
    return data.roles.some((role) => {
      const current = dirty[role.id];
      if (!current) return false;
      if (current.size !== role.permissionKeys.length) return true;
      return role.permissionKeys.some((key) => !current.has(key));
    });
  }, [data, dirty]);

  const update = useMutation({
    mutationFn: async ({ id, permissionKeys }: { id: string; permissionKeys: string[] }) =>
      (await api.put(`/admin/roles/${id}/permissions`, { permissionKeys })).data,
  });

  const create = useMutation({
    mutationFn: async (payload: typeof newRole) =>
      (await api.post("/admin/roles", payload)).data,
    onSuccess: () => {
      setCreating(false);
      setNewRole({ name: "", slug: "", description: "", color: "#2563EB" });
      void queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });

  async function saveAll() {
    if (!data) return;
    try {
      for (const role of data.roles) {
        const permissions = dirty[role.id];
        if (!permissions) continue;
        const current = new Set(role.permissionKeys);
        if (
          permissions.size === current.size &&
          role.permissionKeys.every((k) => permissions.has(k))
        ) continue;
        await update.mutateAsync({ id: role.id, permissionKeys: Array.from(permissions) });
      }
      void queryClient.invalidateQueries({ queryKey: ["roles"] });
      toast.success("Permissions saved");
    } catch (err) {
      toast.error(extractMessage(err));
    }
  }

  if (isLoading || !data) return <Skeleton className="h-96 w-full" />;

  const categories = Array.from(new Set(data.permissions.map((p) => p.category)));

  return (
    <div className="space-y-6 pb-24">
      <PageHeader
        eyebrow="Access control"
        title="Roles & Permissions"
        description="Design least-privilege access across the admin experience."
        actions={
          <Dialog open={creating} onOpenChange={setCreating}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4" /> New role</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create role</DialogTitle></DialogHeader>
              <div className="grid gap-3">
                <div className="space-y-1">
                  <Label>Display name</Label>
                  <Input
                    value={newRole.name}
                    onChange={(e) =>
                      setNewRole((r) => ({
                        ...r,
                        name: e.target.value,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Slug</Label>
                  <Input
                    value={newRole.slug}
                    onChange={(e) => setNewRole((r) => ({ ...r, slug: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Textarea
                    value={newRole.description}
                    onChange={(e) => setNewRole((r) => ({ ...r, description: e.target.value }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
                <Button disabled={create.isPending} onClick={() => create.mutate(newRole)}>
                  Create role
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.roles.map((role) => (
          <Card key={role.id}>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start justify-between">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: role.color ?? "#2563EB" }}
                >
                  <ShieldCheck className="h-5 w-5" />
                </div>
                {role.isSystem ? (
                  <Badge variant="muted">System</Badge>
                ) : (
                  <Badge variant="primary">Custom</Badge>
                )}
              </div>
              <div>
                <p className="font-headline text-lg font-bold">{role.name}</p>
                <p className="line-clamp-2 text-sm text-on-surface-variant">
                  {role.description ?? "No description."}
                </p>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-surface-container-low p-3 text-sm">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <Users className="h-4 w-4" /> {role.userCount} assigned
                </div>
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <Key className="h-4 w-4" /> {role.permissionKeys.length} perms
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-headline text-lg font-bold">Permission matrix</p>
              <p className="text-sm text-on-surface-variant">
                Toggle granted permissions per role. Super Admin always has every permission.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="min-w-[720px] w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant/50 bg-surface-container-low text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="sticky left-0 bg-surface-container-low px-4 py-3 text-left">
                  Permission
                </th>
                {data.roles.map((role) => (
                  <th key={role.id} className="px-4 py-3 text-center">
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="font-semibold text-on-surface">{role.name}</span>
                      <span className="text-[10px] text-on-surface-variant">{role.slug}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <>
                  <tr key={category} className="bg-surface-container-low/40">
                    <td
                      colSpan={data.roles.length + 1}
                      className="px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-on-surface-variant"
                    >
                      {category}
                    </td>
                  </tr>
                  {data.permissions
                    .filter((p) => p.category === category)
                    .map((perm) => (
                      <tr key={perm.id} className="border-t border-outline-variant/30">
                        <td className="sticky left-0 bg-surface-container-lowest px-4 py-3">
                          <p className="font-semibold text-on-surface">{perm.label}</p>
                          <p className="text-xs text-on-surface-variant">
                            {perm.description}
                          </p>
                        </td>
                        {data.roles.map((role) => {
                          const granted = (dirty[role.id] ?? new Set()).has(perm.key);
                          const disabled = role.slug === "super-admin";
                          return (
                            <td
                              key={role.id}
                              className={cn(
                                "px-4 py-3 text-center",
                                disabled && "bg-primary-fixed/30",
                              )}
                            >
                              <Checkbox
                                disabled={disabled}
                                checked={disabled ? true : granted}
                                onCheckedChange={(checked) => {
                                  setDirty((prev) => {
                                    const next = { ...prev };
                                    const current = new Set(next[role.id] ?? []);
                                    if (checked) current.add(perm.key);
                                    else current.delete(perm.key);
                                    next[role.id] = current;
                                    return next;
                                  });
                                }}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {hasChanges ? (
        <div className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-4 py-3 shadow-panel">
          <p className="text-sm font-semibold text-on-surface">You have unsaved changes.</p>
          <Button
            size="sm"
            onClick={() => saveAll()}
            disabled={update.isPending}
          >
            <Save className="h-4 w-4" /> Save permissions
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default RolesPage;
