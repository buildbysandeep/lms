import type { FastifyInstance } from "fastify";
import * as controller from "./analytics.controller.js";

export async function teacherAnalyticsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/courses/:courseId/analytics", (req) => controller.get(req));
}
