import type { FastifyInstance } from "fastify";
import { studentAuthRoutes } from "./auth/auth.routes.js";
import { studentCatalogRoutes } from "./catalog/catalog.routes.js";
import { studentMyCoursesRoutes } from "./my-courses/my-courses.routes.js";
import { studentCourseHomeRoutes } from "./course-home/course-home.routes.js";
import { studentLessonsRoutes } from "./lessons/lessons.routes.js";
import { studentQnARoutes } from "./qna/qna.routes.js";
import { studentWishlistRoutes } from "./wishlist/wishlist.routes.js";
import { studentCertificatesRoutes } from "./certificates/certificates.routes.js";
import { studentPurchasesRoutes } from "./purchases/purchases.routes.js";
import { studentSettingsRoutes } from "./settings/settings.routes.js";
import { studentHelpRoutes } from "./help/help.routes.js";
import { studentMarketingRoutes } from "./marketing/marketing.routes.js";
import { studentReviewsRoutes } from "./reviews/reviews.routes.js";
import { studentAnnouncementsRoutes } from "./announcements/announcements.routes.js";
import { studentInstructorsRoutes } from "./instructors/instructors.routes.js";

export async function registerStudentModules(app: FastifyInstance) {
  await app.register(studentAuthRoutes, { prefix: "/api/student/auth" });
  await app.register(studentMarketingRoutes, { prefix: "/api/student/marketing" });
  await app.register(studentInstructorsRoutes, { prefix: "/api/student/instructors" });
  await app.register(studentCatalogRoutes, { prefix: "/api/student/catalog" });
  await app.register(studentMyCoursesRoutes, { prefix: "/api/student/my-courses" });
  await app.register(studentCourseHomeRoutes, { prefix: "/api/student/courses" });
  await app.register(studentLessonsRoutes, { prefix: "/api/student/lessons" });
  await app.register(studentQnARoutes, { prefix: "/api/student/qna" });
  await app.register(studentWishlistRoutes, { prefix: "/api/student/wishlist" });
  await app.register(studentCertificatesRoutes, { prefix: "/api/student/certificates" });
  await app.register(studentPurchasesRoutes, { prefix: "/api/student/purchases" });
  await app.register(studentSettingsRoutes, { prefix: "/api/student/settings" });
  await app.register(studentHelpRoutes, { prefix: "/api/student/help" });
  await app.register(studentReviewsRoutes, { prefix: "/api/student/reviews" });
  await app.register(studentAnnouncementsRoutes, { prefix: "/api/student/announcements" });
}
