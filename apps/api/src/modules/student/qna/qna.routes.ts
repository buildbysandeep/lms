import type { FastifyInstance } from "fastify";
import * as controller from "./qna.controller.js";

export async function studentQnARoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/notifications/unread-count", (req) => controller.qnaReplyUnreadCount(req));
  app.get("/notifications", (req) => controller.listReplyNotifications(req));
  app.get("/course/:courseId", (req) => controller.listThreads(req));
  app.get("/:id", (req) => controller.getThread(req));
  app.post("/", (req) => controller.createThread(req));
  app.post("/:id/reply", (req) => controller.reply(req));
  app.post("/:id/vote", (req) => controller.vote(req));
}
