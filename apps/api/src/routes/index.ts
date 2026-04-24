import type { FastifyInstance } from "fastify";
import { registerAdminModules } from "../modules/admin/index.js";
import { registerTeacherModules } from "../modules/teacher/index.js";
import { registerStudentModules } from "../modules/student/index.js";
import { easebuzzPublicRoutes } from "../modules/payments/easebuzz.routes.js";
import { publicCertificateRoutes } from "../modules/public/certificates.routes.js";

export async function registerRoutes(app: FastifyInstance) {
  await registerAdminModules(app);
  await registerTeacherModules(app);
  await registerStudentModules(app);
  await app.register(easebuzzPublicRoutes, { prefix: "/api/payments/easebuzz" });
  await app.register(publicCertificateRoutes, { prefix: "/api/public" });
}
