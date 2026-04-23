import type { FastifyInstance } from "fastify";
import * as controller from "./dashboard.controller.js";

export async function teacherDashboardRoutes(app: FastifyInstance) {
  app.get("/", { onRequest: [app.requireTeacher] }, (req) => controller.getDashboard(req));
}
