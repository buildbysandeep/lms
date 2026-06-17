import { requireSession } from "@/lib/auth";
import { apiGet } from "@/lib/api";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { VerifyBanner } from "@/components/shell/verify-banner";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const needsVerification = session.user.emailVerified === false;
  let unreadAnnouncements = 0;
  let unreadQnaReplies = 0;
  try {
    const [ann, qna] = await Promise.all([
      apiGet<{ unreadCount: number }>("/api/student/announcements/unread-count"),
      apiGet<{ unreadCount: number }>("/api/student/qna/notifications/unread-count"),
    ]);
    unreadAnnouncements = ann.unreadCount;
    unreadQnaReplies = qna.unreadCount;
  } catch {
    /* optional */
  }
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
          unreadAnnouncements={unreadAnnouncements}
          initialQnaUnreadCount={unreadQnaReplies}
        />
        {needsVerification && <VerifyBanner />}
        <div className="p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}
