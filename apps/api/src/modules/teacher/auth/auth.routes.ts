import type { FastifyInstance } from "fastify";
import * as controller from "./auth.controller.js";

export async function teacherAuthRoutes(app: FastifyInstance) {
  app.post("/login", (req, reply) => controller.login(app, req, reply));
  app.get("/me", { onRequest: [app.requireTeacher] }, (req) => controller.me(req));
  app.post("/logout", { onRequest: [app.requireTeacher] }, (req) => controller.logout(req));
}
