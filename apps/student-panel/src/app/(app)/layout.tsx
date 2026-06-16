import { requireSession } from "@/lib/auth";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { VerifyBanner } from "@/components/shell/verify-banner";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const needsVerification = session.user.emailVerified === false;
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="md:ml-64 min-h-screen">
        <Topbar
          user={session.user}
          stats={{
            streakDays: session.user.studentProfile.streakDays,
            totalXP: session.user.studentProfile.totalXP,
          }}
        />
        {needsVerification && <VerifyBanner />}
        <div className="p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}
