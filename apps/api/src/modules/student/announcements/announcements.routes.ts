import type { FastifyInstance } from "fastify";
import * as controller from "./announcements.controller.js";

export async function studentAnnouncementsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.authenticate);

  app.get("/", (req) => controller.list(req));
  app.get("/unread-count", (req) => controller.unreadCount(req));
  app.get("/:id", (req) => controller.getOne(req));
  app.post("/:id/read", (req) => controller.markRead(req));
}
