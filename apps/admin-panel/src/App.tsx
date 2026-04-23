import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import { AdminLayout } from "@/components/shell/layout";
import { ProtectedRoute } from "@/components/shell/protected-route";
import { LoginPage } from "@/pages/login";
import { DashboardPage } from "@/pages/dashboard";
import { ReportsPage } from "@/pages/reports";
import { StudentsPage } from "@/pages/students";
import { StudentDetailPage } from "@/pages/student-detail";
import { TeachersPage } from "@/pages/teachers";
import { TeacherDetailPage } from "@/pages/teacher-detail";
import { ApprovalsPage } from "@/pages/approvals";
import { CoursesPage } from "@/pages/courses";
import { CategoriesPage } from "@/pages/categories";
import { PayoutsPage } from "@/pages/payouts";
import { AnnouncementsPage } from "@/pages/announcements";
import { AuditPage } from "@/pages/audit";
import { SettingsPage } from "@/pages/settings";
import { RolesPage } from "@/pages/roles";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider delayDuration={100}>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/students" element={<StudentsPage />} />
                <Route path="/students/:id" element={<StudentDetailPage />} />
                <Route path="/teachers" element={<TeachersPage />} />
                <Route path="/teachers/:id" element={<TeacherDetailPage />} />
                <Route path="/approvals" element={<ApprovalsPage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/payouts" element={<PayoutsPage />} />
                <Route path="/announcements" element={<AnnouncementsPage />} />
                <Route path="/audit" element={<AuditPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/roles" element={<RolesPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
