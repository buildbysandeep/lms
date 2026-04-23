import type { FastifyInstance } from "fastify";
import * as controller from "./reviews.controller.js";

export async function studentReviewsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.post("/", (req) => controller.upsert(req));
  app.get("/course/:courseId", (req) => controller.getMine(req));
  app.delete("/course/:courseId", (req) => controller.remove(req));
}
