import type { FastifyInstance } from "fastify";
import { authRoutes } from "./auth.js";
import { dashboardRoutes } from "./dashboard.js";
import { reportsRoutes } from "./reports.js";
import { studentRoutes } from "./students.js";
import { teacherRoutes } from "./teachers.js";
import { courseRoutes } from "./courses.js";
import { approvalRoutes } from "./approvals.js";
import { categoryRoutes } from "./categories.js";
import { payoutRoutes } from "./payouts.js";
import { announcementRoutes } from "./announcements.js";
import { auditRoutes } from "./audit.js";
import { settingsRoutes } from "./settings.js";
import { roleRoutes } from "./roles.js";
import { registerTeacherModules } from "../modules/teacher/index.js";
import { registerStudentModules } from "../modules/student/index.js";

export async function registerRoutes(app: FastifyInstance) {
  await app.register(authRoutes, { prefix: "/api/auth" });
  await app.register(dashboardRoutes, { prefix: "/api/admin/dashboard" });
  await app.register(reportsRoutes, { prefix: "/api/admin/reports" });
  await app.register(studentRoutes, { prefix: "/api/admin/students" });
  await app.register(teacherRoutes, { prefix: "/api/admin/teachers" });
  await app.register(courseRoutes, { prefix: "/api/admin/courses" });
  await app.register(approvalRoutes, { prefix: "/api/admin/approvals" });
  await app.register(categoryRoutes, { prefix: "/api/admin/categories" });
  await app.register(payoutRoutes, { prefix: "/api/admin/payouts" });
  await app.register(announcementRoutes, { prefix: "/api/admin/announcements" });
  await app.register(auditRoutes, { prefix: "/api/admin/audit" });
  await app.register(settingsRoutes, { prefix: "/api/admin/settings" });
  await app.register(roleRoutes, { prefix: "/api/admin/roles" });

  await registerTeacherModules(app);
  await registerStudentModules(app);
}
