import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Film, Save, Settings as SettingsIcon, Search, ShieldCheck } from "lucide-react";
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
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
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

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<SettingsResponse>({
    queryKey: ["settings"],
    queryFn: async () => (await api.get<SettingsResponse>("/admin/settings")).data,
  });

  const save = useMutation({
    mutationFn: async (payload: { category: string; values: Record<string, unknown> }) =>
      (await api.put("/admin/settings", payload)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings"] }),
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
      siteName: String(g["general.siteName"] ?? general.siteName),
      supportEmail: String(g["general.supportEmail"] ?? general.supportEmail),
      maintenanceMode: Boolean(g["general.maintenanceMode"] ?? general.maintenanceMode),
    });
    setSeo({
      titleTemplate: String(s["seo.titleTemplate"] ?? seo.titleTemplate),
      description: String(s["seo.description"] ?? seo.description),
    });
    const md = data.settings.media ?? {};
    setMedia({
      useStream: Boolean(md["media.useStream"] ?? false),
      useAvScan: Boolean(md["media.useAvScan"] ?? false),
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
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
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
                    Only admin users can reach the platform when enabled.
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
                    save.mutate({
                      category: "general",
                      values: {
                        "general.siteName": general.siteName,
                        "general.supportEmail": general.supportEmail,
                        "general.maintenanceMode": general.maintenanceMode,
                      },
                    })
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

        <TabsContent value="integrations">
          <Card>
            <CardContent className="space-y-3 py-6">
              <IntegrationRow
                name="Stripe"
                description="Connected — processing live payouts."
                status="connected"
              />
              <IntegrationRow
                name="SendGrid"
                description="Transactional email provider."
                status="connected"
              />
              <IntegrationRow
                name="Slack"
                description="Incident and audit alerts channel."
                status="not_connected"
              />
              <IntegrationRow
                name="Intercom"
                description="Support chat widget."
                status="not_connected"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardContent className="space-y-4 py-6">
              <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
                <div>
                  <p className="font-semibold">Require 2FA for administrators</p>
                  <p className="text-sm text-on-surface-variant">
                    Enforce time-based one-time passwords for all admin logins.
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
                <div>
                  <p className="font-semibold">Session timeout (15 minutes)</p>
                  <p className="text-sm text-on-surface-variant">
                    Idle sessions automatically sign out after 15 minutes.
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
                <div>
                  <p className="font-semibold">IP allowlist for admin portal</p>
                  <p className="text-sm text-on-surface-variant">
                    Restrict admin logins to a curated list of office IPs.
                  </p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default SettingsPage;

function IntegrationRow({
  name,
  description,
  status,
}: {
  name: string;
  description: string;
  status: "connected" | "not_connected";
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-outline-variant/40 p-4">
      <div>
        <p className="font-semibold">{name}</p>
        <p className="text-sm text-on-surface-variant">{description}</p>
      </div>
      {status === "connected" ? (
        <span className="chip bg-secondary-container text-on-secondary-container">Connected</span>
      ) : (
        <Button size="sm" variant="outline">Connect</Button>
      )}
    </div>
  );
}
