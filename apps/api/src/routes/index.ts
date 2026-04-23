import type { FastifyInstance } from "fastify";
import { registerAdminModules } from "../modules/admin/index.js";
import { registerTeacherModules } from "../modules/teacher/index.js";
import { registerStudentModules } from "../modules/student/index.js";

export async function registerRoutes(app: FastifyInstance) {
  await registerAdminModules(app);
  await registerTeacherModules(app);
  await registerStudentModules(app);
}
