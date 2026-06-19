import type { FastifyInstance } from "fastify";
import { authRoutes } from "./auth/auth.routes.js";
import { dashboardRoutes } from "./dashboard/dashboard.routes.js";
import { reportsRoutes } from "./reports/reports.routes.js";
import { studentRoutes } from "./students/students.routes.js";
import { teacherRoutes } from "./teachers/teachers.routes.js";
import { courseRoutes } from "./courses/courses.routes.js";
import { approvalRoutes } from "./approvals/approvals.routes.js";
import { categoryRoutes } from "./categories/categories.routes.js";
import { payoutRoutes } from "./payouts/payouts.routes.js";
import { announcementRoutes } from "./announcements/announcements.routes.js";
import { auditRoutes } from "./audit/audit.routes.js";
import { settingsRoutes } from "./settings/settings.routes.js";
import { roleRoutes } from "./roles/roles.routes.js";
import { adminSearchRoutes } from "./search/search.routes.js";
import { adminCurriculumRoutes } from "./curriculum/curriculum.routes.js";
import { adminReviewsRoutes } from "./reviews/reviews.routes.js";
import { adminCourseInsightsRoutes } from "./course-insights/course-insights.routes.js";
import { adminEmailRoutes } from "./emails/emails.routes.js";
import { adminMarketingRoutes } from "./marketing/marketing.routes.js";
import { adminNotificationRoutes } from "./notifications/notifications.routes.js";

export async function registerAdminModules(app: FastifyInstance) {
  await app.register(authRoutes, { prefix: "/api/auth" });
  await app.register(dashboardRoutes, { prefix: "/api/admin/dashboard" });
  await app.register(reportsRoutes, { prefix: "/api/admin/reports" });
  await app.register(studentRoutes, { prefix: "/api/admin/students" });
  await app.register(teacherRoutes, { prefix: "/api/admin/teachers" });
  await app.register(courseRoutes, { prefix: "/api/admin/courses" });
  // Admin curriculum editing (reuses teacher service with admin override).
  await app.register(adminCurriculumRoutes, { prefix: "/api/admin" });
  await app.register(adminReviewsRoutes, { prefix: "/api/admin" });
  await app.register(adminCourseInsightsRoutes, { prefix: "/api/admin" });
  await app.register(approvalRoutes, { prefix: "/api/admin/approvals" });
  await app.register(categoryRoutes, { prefix: "/api/admin/categories" });
  await app.register(payoutRoutes, { prefix: "/api/admin/payouts" });
  await app.register(announcementRoutes, { prefix: "/api/admin/announcements" });
  await app.register(auditRoutes, { prefix: "/api/admin/audit" });
  await app.register(settingsRoutes, { prefix: "/api/admin/settings" });
  await app.register(roleRoutes, { prefix: "/api/admin/roles" });
  await app.register(adminSearchRoutes, { prefix: "/api/admin/search" });
  await app.register(adminEmailRoutes, { prefix: "/api/admin/emails" });
  await app.register(adminMarketingRoutes, { prefix: "/api/admin/marketing" });
  await app.register(adminNotificationRoutes, { prefix: "/api/admin/notifications" });
}
