import type { FastifyInstance } from "fastify";
import * as controller from "./notifications.controller.js";

export async function teacherNotificationRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/", (req) => controller.list(req));
  app.get("/unread-count", (req) => controller.unreadCount(req));
  app.post("/mark-all-read", (req) => controller.markAllRead(req));
  app.post("/:id/read", (req) => controller.markRead(req));
}
