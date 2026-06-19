import type { FastifyInstance } from "fastify";
import * as controller from "./notifications.controller.js";

export async function adminNotificationRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", (req) => controller.list(req));
  app.get("/unread-count", (req) => controller.unreadCount(req));
  app.post("/mark-all-read", (req) => controller.markAllRead(req));
  app.post("/:id/read", (req) => controller.markRead(req));
}
