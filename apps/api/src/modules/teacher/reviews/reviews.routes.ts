import type { FastifyInstance } from "fastify";
import * as controller from "./reviews.controller.js";

export async function teacherReviewsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/courses/:courseId/reviews", (req) => controller.list(req));
  app.post("/reviews/:id/respond", (req) => controller.respond(req));
  app.delete("/reviews/:id/respond", (req) => controller.clearResponse(req));
}
