import type { FastifyInstance } from "fastify";
import * as controller from "./profile.controller.js";

export async function teacherProfileRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/", (req) => controller.getProfile(req));
  app.patch("/", (req) => controller.updateProfile(req));
}
