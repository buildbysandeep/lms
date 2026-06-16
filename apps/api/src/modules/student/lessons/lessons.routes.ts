import type { FastifyInstance } from "fastify";
import * as controller from "./lessons.controller.js";

export async function studentLessonsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/resume/:courseId", (req) => controller.resume(req));
  app.get("/:id", (req) => controller.getLesson(req));
  app.post("/:id/progress", (req) => controller.updateProgress(req));
  app.post("/:id/quiz/start", (req) => controller.startQuiz(req));
  app.post("/:id/quiz", (req) => controller.submitQuiz(req));
  app.post("/:id/submission", (req) => controller.submitAssignment(req));
}
