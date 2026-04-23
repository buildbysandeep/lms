import type { FastifyInstance } from "fastify";
import * as controller from "./my-courses.controller.js";

export async function studentMyCoursesRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/", (req) => controller.overview(req));
}
