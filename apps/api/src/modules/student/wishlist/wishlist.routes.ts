import type { FastifyInstance } from "fastify";
import * as controller from "./wishlist.controller.js";

export async function studentWishlistRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/", (req) => controller.list(req));
  app.post("/", (req) => controller.add(req));
  app.delete("/:courseId", (req) => controller.remove(req));
}
