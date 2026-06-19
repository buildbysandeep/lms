import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Film, Save, Settings as SettingsIcon, Search, ShieldCheck, Lock } from "lucide-react";
import { toast } from "sonner";
import { brand } from "@lms/config";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell/page-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Textarea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Switch,
  Skeleton,
} from "@lms/ui";
type SettingsResponse = {
  settings: Record<string, Record<string, unknown>>;
  raw: Array<{ id: string; key: string; category: string; label: string | null; value: unknown }>;
};

type GeneralForm = {
  siteName: string;
  supportEmail: string;
  maintenanceMode: boolean;
};

type SeoForm = {
  titleTemplate: string;
  description: string;
};

type MediaForm = {
  useStream: boolean;
  useAvScan: boolean;
};

function readSetting(
  grouped: Record<string, unknown>,
  key: string,
  fallback: unknown,
): unknown {
  const category = key.split(".")[0];
  const legacyKey = category ? `${category}.${key}` : null;
  if (grouped[key] !== undefined) return grouped[key];
  if (legacyKey && grouped[legacyKey] !== undefined) return grouped[legacyKey];
  return fallback;
}

function readBool(grouped: Record<string, unknown>, key: string, fallback: boolean): boolean {
  return Boolean(readSetting(grouped, key, fallback));
}

function readString(grouped: Record<string, unknown>, key: string, fallback: string): string {
  return String(readSetting(grouped, key, fallback));
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<SettingsResponse>({
    queryKey: ["settings"],
    queryFn: async () => (await api.get<SettingsResponse>("/admin/settings")).data,
  });

  const save = useMutation({
    mutationFn: async (payload: { category: string; values: Record<string, unknown> }) =>
      (await api.put("/admin/settings", payload)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
  });

  const [general, setGeneral] = useState<GeneralForm>({
    siteName: brand.legalName,
    supportEmail: brand.contact.supportEmail,
    maintenanceMode: false,
  });
  const [seo, setSeo] = useState<SeoForm>({
    titleTemplate: brand.seo.courseTitleTemplate,
    description: brand.defaultDescription,
  });
  const [media, setMedia] = useState<MediaForm>({
    useStream: false,
    useAvScan: false,
  });

  useEffect(() => {
    if (!data) return;
    const g = data.settings.general ?? {};
    const s = data.settings.seo ?? {};
    setGeneral({
      siteName: readString(g, "general.siteName", general.siteName),
      supportEmail: readString(g, "general.supportEmail", general.supportEmail),
      maintenanceMode: readBool(g, "general.maintenanceMode", general.maintenanceMode),
    });
    setSeo({
      titleTemplate: readString(s, "seo.titleTemplate", seo.titleTemplate),
      description: readString(s, "seo.description", seo.description),
    });
    const md = data.settings.media ?? {};
    setMedia({
      useStream: readBool(md, "media.useStream", false),
      useAvScan: readBool(md, "media.useAvScan", false),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Platform Settings"
        description="Global preferences, branding, SEO defaults and environment switches."
      />

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="media">Media</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SettingsIcon className="h-4 w-4 text-primary" /> Branding & identity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1">
                  <Label>Site name</Label>
                  <Input
                    value={general.siteName}
                    onChange={(e) => setGeneral((g) => ({ ...g, siteName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Support email</Label>
                  <Input
                    value={general.supportEmail}
                    onChange={(e) => setGeneral((g) => ({ ...g, supportEmail: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
                <div>
                  <p className="font-semibold">Maintenance mode</p>
                  <p className="text-sm text-on-surface-variant">
                    Blocks student and teacher access when enabled. Only applies in production. Admin panel is
                    always available.
                  </p>
                </div>
                <Switch
                  checked={general.maintenanceMode}
                  onCheckedChange={(checked) =>
                    setGeneral((g) => ({ ...g, maintenanceMode: Boolean(checked) }))
                  }
                />
              </div>
              <div className="flex justify-end">
                <Button
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate(
                      {
                        category: "general",
                        values: {
                          "general.siteName": general.siteName,
                          "general.supportEmail": general.supportEmail,
                          "general.maintenanceMode": general.maintenanceMode,
                        },
                      },
                      {
                        onSuccess: () => {
                          toast.success("General settings saved");
                          if (general.maintenanceMode) {
                            toast.info(
                              "Maintenance mode saved. It will block student and teacher access.",
                            );
                          }
                        },
                      },
                    )
                  }
                >
                  <Save className="h-4 w-4" /> Save general
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="media">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Film className="h-4 w-4 text-primary" /> Media processing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
                <div className="pr-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <Film className="h-4 w-4 text-primary" /> Use Cloudflare Stream (video transcoding)
                  </p>
                  <p className="text-sm text-on-surface-variant">
                    When ON, uploaded lesson videos are transcoded to adaptive HLS. When OFF
                    (default), videos are stored in R2 and served directly as MP4 — instantly
                    playable, no processing. Requires Stream API credentials to be configured.
                  </p>
                </div>
                <Switch
                  checked={media.useStream}
                  onCheckedChange={(checked) => setMedia((m) => ({ ...m, useStream: Boolean(checked) }))}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
                <div className="pr-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <ShieldCheck className="h-4 w-4 text-primary" /> Use antivirus scanning
                  </p>
                  <p className="text-sm text-on-surface-variant">
                    When ON, uploaded files are scanned for malware before being marked ready.
                    When OFF (default), uploads are accepted without scanning. Requires a scanner
                    endpoint to be configured.
                  </p>
                </div>
                <Switch
                  checked={media.useAvScan}
                  onCheckedChange={(checked) => setMedia((m) => ({ ...m, useAvScan: Boolean(checked) }))}
                />
              </div>

              <p className="rounded-lg bg-surface-container-low p-3 text-xs text-on-surface-variant">
                Note: a feature only runs when its toggle is ON <strong>and</strong> the underlying
                integration is configured on the server. Turning a toggle on without credentials is
                a safe no-op.
              </p>

              <div className="flex justify-end">
                <Button
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate(
                      {
                        category: "media",
                        values: {
                          "media.useStream": media.useStream,
                          "media.useAvScan": media.useAvScan,
                        },
                      },
                      { onSuccess: () => toast.success("Media settings saved") },
                    )
                  }
                >
                  <Save className="h-4 w-4" /> Save media settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="seo">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-4 w-4 text-primary" /> SEO defaults
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <Label>Meta title template</Label>
                <Input
                  value={seo.titleTemplate}
                  onChange={(e) => setSeo((s) => ({ ...s, titleTemplate: e.target.value }))}
                />
                <p className="text-xs text-on-surface-variant">
                  Use <code>{"{course_title}"}</code> as a placeholder.
                </p>
              </div>
              <div className="space-y-1">
                <Label>Meta description</Label>
                <Textarea
                  value={seo.description}
                  onChange={(e) => setSeo((s) => ({ ...s, description: e.target.value }))}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate({
                      category: "seo",
                      values: {
                        "seo.titleTemplate": seo.titleTemplate,
                        "seo.description": seo.description,
                      },
                    })
                  }
                >
                  <Save className="h-4 w-4" /> Save SEO
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" /> Security configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="rounded-xl border border-outline-variant/40 bg-surface-container-low p-5">
                <p className="text-sm font-semibold text-on-surface">
                  Security settings are managed via environment variables
                </p>
                <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                  Admin security policies (2FA enforcement, session timeout, IP allowlists, JWT
                  secrets) are configured at the server level through environment variables in your
                  deployment configuration. This ensures they cannot be changed without server
                  access and are never stored in the database.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-on-surface-variant font-mono">
                  {[
                    "JWT_SECRET — token signing secret",
                    "ADMIN_2FA_REQUIRED — enforce OTP on every admin login",
                    "SESSION_TIMEOUT_MINUTES — idle session expiry",
                    "ADMIN_IP_ALLOWLIST — comma-separated IP ranges",
                  ].map((v) => (
                    <li key={v} className="flex items-center gap-2">
                      <ShieldCheck className="h-3 w-3 shrink-0 text-primary" />
                      {v}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default SettingsPage;
