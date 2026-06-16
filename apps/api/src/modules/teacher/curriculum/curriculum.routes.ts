import type { FastifyInstance } from "fastify";
import * as controller from "./curriculum.controller.js";

export async function teacherCurriculumRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);

  app.get("/courses/:courseId/curriculum", (req) => controller.getCurriculum(req));
  app.post("/courses/:courseId/modules", (req) => controller.addModule(req));
  app.post("/courses/:courseId/modules/reorder", (req) => controller.reorderModules(req));
  app.patch("/modules/:moduleId", (req) => controller.updateModule(req));
  app.delete("/modules/:moduleId", (req) => controller.deleteModule(req));
  app.post("/modules/:moduleId/lessons", (req) => controller.addLesson(req));
  app.post("/modules/:moduleId/lessons/reorder", (req) => controller.reorderLessons(req));
  app.patch("/lessons/:lessonId", (req) => controller.updateLesson(req));
  app.delete("/lessons/:lessonId", (req) => controller.deleteLesson(req));
  // Cloudflare Stream video: attach a transcoded asset + poll its status.
  app.post("/lessons/:lessonId/video", (req) => controller.attachLessonVideo(req));
  app.get("/lessons/:lessonId/video/status", (req) => controller.refreshLessonVideo(req));
  app.get("/lessons/:lessonId/video/preview", (req) => controller.getLessonVideoPreview(req));
  app.get("/lessons/:lessonId/submissions", (req) => controller.listLessonSubmissions(req));
  app.get("/lessons/:lessonId/resource/preview", (req) => controller.getLessonResourcePreview(req));
}
