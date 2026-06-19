import type { FastifyInstance } from "fastify";
import * as controller from "./profile.controller.js";

export async function teacherProfileRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/", (req) => controller.getProfile(req));
  app.patch("/", (req) => controller.updateProfile(req));
  app.get("/intro-video/preview", (req) => controller.getIntroVideoPreview(req));
  app.post("/intro-video", (req) => controller.attachIntroVideo(req));
  app.patch("/security", (req) => controller.updateSecurity(req));
  app.get("/notifications", (req) => controller.getNotificationPrefs(req));
  app.patch("/notifications", (req) => controller.updateNotificationPrefs(req));
}
