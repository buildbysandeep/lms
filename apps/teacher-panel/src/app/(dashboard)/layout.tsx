import { requireSession } from "@/lib/auth";
import { apiGet } from "@/lib/api";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  let unreadNotifications = 0;
  try {
    const data = await apiGet<{ unreadCount: number }>("/api/teacher/notifications/unread-count");
    unreadNotifications = data.unreadCount;
  } catch {
    /* optional */
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 min-h-screen">
        <Topbar user={session.user} initialUnreadCount={unreadNotifications} />
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
