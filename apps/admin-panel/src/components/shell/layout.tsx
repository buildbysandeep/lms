import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AdminLayout({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-container-low">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="min-h-0 flex-1 overflow-y-auto bg-surface p-6 scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  );
}
