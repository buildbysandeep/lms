import type { FastifyInstance } from "fastify";
import * as controller from "./qna.controller.js";

export async function teacherQnARoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/threads", (req) => controller.list(req));
  app.get("/threads/:id", (req) => controller.get(req));
  app.post("/threads/:id/reply", (req) => controller.reply(req));
  app.post("/threads/:id/mark-answered", (req) => controller.markAnswered(req));
}
