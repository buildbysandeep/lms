import type { FastifyInstance } from "fastify";
import * as controller from "./students.controller.js";

export async function teacherStudentsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/courses/:courseId/students", (req) => controller.list(req));
}
