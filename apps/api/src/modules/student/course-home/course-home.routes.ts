import type { FastifyInstance } from "fastify";
import * as controller from "./course-home.controller.js";

export async function studentCourseHomeRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/:id/home", (req) => controller.getHome(req));
}
