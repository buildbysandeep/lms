import Link from "next/link";
import { Bell, CreditCard, Shield, User as UserIcon } from "lucide-react";
import { apiGet } from "@/lib/api";
import { ProfileForm } from "./profile-form";
import { NotificationsForm } from "./notifications-form";
import { BillingSection } from "./billing-section";
import { SecuritySection } from "./security-section";

export const dynamic = "force-dynamic";

type Settings = {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    location: string | null;
    bio: string | null;
    avatarUrl: string | null;
  };
  profile: {
    id: string;
    headline: string | null;
    timezone: string | null;
    language: string;
    weeklyGoalXP: number;
    subscriptionTier: "FREE" | "PREMIUM" | "PRO";
    subscriptionRenewsAt: string | null;
  };
  notifications: {
    marketingEmails: boolean;
    productUpdates: boolean;
    weeklyDigest: boolean;
    pushAnnouncements: boolean;
  };
  paymentMethods: Array<{
    id: string;
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
    holderName: string | null;
    isDefault: boolean;
  }>;
  security: {
    twoFactorEnabled: boolean;
  };
};

const TABS = [
  { id: "profile", label: "Profile", Icon: UserIcon },
  { id: "notifications", label: "Notifications", Icon: Bell },
  { id: "billing", label: "Billing", Icon: CreditCard },
  { id: "security", label: "Security", Icon: Shield },
] as const;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.id === sp.tab)?.id ?? "profile") as (typeof TABS)[number]["id"];
  const data = await apiGet<Settings>("/api/student/settings");

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Account</p>
        <h1 className="font-headline text-4xl font-extrabold">Settings</h1>
        <p className="mt-1 text-on-surface-variant">
          Manage your profile, notifications, billing, and security.
        </p>
      </header>

      <nav className="surface-card flex flex-wrap gap-1 p-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <Link
            key={id}
            href={`/settings?tab=${id}`}
            className={`flex flex-1 min-w-[140px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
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
        {tab === "profile" && <ProfileForm user={data.user} profile={data.profile} />}
        {tab === "notifications" && <NotificationsForm notifications={data.notifications} />}
        {tab === "billing" && (
          <BillingSection
            paymentMethods={data.paymentMethods}
            subscription={{
              tier: data.profile.subscriptionTier,
              renewsAt: data.profile.subscriptionRenewsAt,
            }}
          />
        )}
        {tab === "security" && <SecuritySection twoFactorEnabled={data.security.twoFactorEnabled} />}
      </div>
    </div>
  );
}
