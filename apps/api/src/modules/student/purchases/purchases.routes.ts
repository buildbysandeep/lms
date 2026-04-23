import type { FastifyInstance } from "fastify";
import * as controller from "./purchases.controller.js";

export async function studentPurchasesRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/", (req) => controller.list(req));
}
