import type { FastifyInstance } from "fastify";
import * as controller from "./courses.controller.js";

export async function teacherCourseRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);

  app.get("/", (req) => controller.list(req));
  app.post("/", (req) => controller.create(req));
  app.get("/:id", (req) => controller.get(req));
  app.patch("/:id", (req) => controller.update(req));
  app.post("/:id/request-deletion", (req) => controller.requestDeletion(req));
  app.get("/:id/readiness", (req) => controller.readiness(req));
  app.post("/:id/submit-for-review", (req) => controller.submit(req));
  app.post("/:id/publish", (req) => controller.publish(req));
}
