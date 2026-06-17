import type { FastifyInstance } from "fastify";
import { teacherAuthRoutes } from "./auth/auth.routes.js";
import { teacherDashboardRoutes } from "./dashboard/dashboard.routes.js";
import { teacherProfileRoutes } from "./profile/profile.routes.js";
import { teacherCourseRoutes } from "./courses/courses.routes.js";
import { teacherCurriculumRoutes } from "./curriculum/curriculum.routes.js";
import { teacherStudentsRoutes } from "./students/students.routes.js";
import { teacherAnalyticsRoutes } from "./analytics/analytics.routes.js";
import { teacherAnnouncementsRoutes } from "./announcements/announcements.routes.js";
import { teacherQnARoutes } from "./qna/qna.routes.js";
import { teacherReviewsRoutes } from "./reviews/reviews.routes.js";
import { teacherEarningsRoutes } from "./earnings/earnings.routes.js";
import { teacherMetaRoutes } from "./meta/meta.routes.js";
import { teacherNotificationRoutes } from "./notifications/notifications.routes.js";

export async function registerTeacherModules(app: FastifyInstance) {
  await app.register(teacherAuthRoutes, { prefix: "/api/teacher/auth" });
  await app.register(teacherDashboardRoutes, { prefix: "/api/teacher/dashboard" });
  await app.register(teacherProfileRoutes, { prefix: "/api/teacher/profile" });
  await app.register(teacherCourseRoutes, { prefix: "/api/teacher/courses" });
  // Curriculum, students, analytics, announcements, reviews all share the /api/teacher root
  await app.register(teacherCurriculumRoutes, { prefix: "/api/teacher" });
  await app.register(teacherStudentsRoutes, { prefix: "/api/teacher" });
  await app.register(teacherAnalyticsRoutes, { prefix: "/api/teacher" });
  await app.register(teacherAnnouncementsRoutes, { prefix: "/api/teacher" });
  await app.register(teacherReviewsRoutes, { prefix: "/api/teacher" });
  await app.register(teacherQnARoutes, { prefix: "/api/teacher/qna" });
  await app.register(teacherEarningsRoutes, { prefix: "/api/teacher/earnings" });
  await app.register(teacherMetaRoutes, { prefix: "/api/teacher/meta" });
  await app.register(teacherNotificationRoutes, { prefix: "/api/teacher/notifications" });
}
