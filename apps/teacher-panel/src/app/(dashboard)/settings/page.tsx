import Link from "next/link";
import { Bell, Shield, User as UserIcon } from "lucide-react";
import { apiGet } from "@/lib/api";
import { AccountForm } from "./account-form";
import { SecuritySection } from "./security-section";
import { NotificationsSection } from "./notifications-section";

export const dynamic = "force-dynamic";

type SettingsData = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  location: string | null;
  security: {
    twoFactorEnabled: boolean;
  };
};

type NotifPrefs = {
  emailQna: boolean;
  emailEnrollments: boolean;
  emailReviews: boolean;
  emailPayouts: boolean;
  emailMarketing: boolean;
};

const TABS = [
  { id: "account", label: "Account", Icon: UserIcon },
  { id: "security", label: "Security", Icon: Shield },
  { id: "notifications", label: "Notifications", Icon: Bell },
] as const;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.id === sp.tab)?.id ?? "account") as (typeof TABS)[number]["id"];
  const [data, notifPrefs] = await Promise.all([
    apiGet<SettingsData>("/api/teacher/profile/"),
    apiGet<NotifPrefs>("/api/teacher/profile/notifications").catch(
      () => ({ emailQna: true, emailEnrollments: true, emailReviews: true, emailPayouts: true, emailMarketing: false }),
    ),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Instructor</p>
        <h1 className="font-headline text-4xl font-extrabold">Settings</h1>
        <p className="mt-1 text-on-surface-variant">
          Manage your account, security, and notification preferences.
        </p>
      </header>

      <nav className="surface-card flex flex-wrap gap-1 p-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <Link
            key={id}
            href={`/settings?tab=${id}`}
            className={`flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
              tab === id
                ? "bg-primary text-on-primary shadow"
                : "text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>

      <div>
        {tab === "account" && (
          <AccountForm
            account={{
              name: data.name,
              email: data.email,
              phone: data.phone,
              location: data.location,
            }}
          />
        )}
        {tab === "security" && <SecuritySection twoFactorEnabled={data.security.twoFactorEnabled} />}
        {tab === "notifications" && <NotificationsSection prefs={notifPrefs} />}
      </div>
    </div>
  );
}
