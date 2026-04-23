import type { FastifyInstance } from "fastify";
import * as controller from "./marketing.controller.js";

export async function studentMarketingRoutes(app: FastifyInstance) {
  app.get("/home", (req) => controller.getHome(req));
}
