import type { FastifyInstance } from "fastify";
import * as controller from "./announcements.controller.js";

export async function teacherAnnouncementsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);

  app.get("/courses/:courseId/announcements", (req) => controller.list(req));
  app.post("/courses/:courseId/announcements", (req) => controller.create(req));
  app.patch("/announcements/:id", (req) => controller.update(req));
  app.delete("/announcements/:id", (req) => controller.remove(req));
  app.get("/announcements/:id", (req) => controller.detail(req));
  app.post("/announcements/:id/send", (req) => controller.send(req));
}
