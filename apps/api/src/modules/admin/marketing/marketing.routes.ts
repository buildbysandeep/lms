import type { FastifyInstance } from "fastify";
import { PERMISSION_KEYS } from "../../../lib/constants.js";
import * as controller from "./marketing.controller.js";

export async function adminMarketingRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);
  app.addHook("onRequest", app.requirePermission(PERMISSION_KEYS.MARKETING_MANAGE));

  app.get("/homepage", (req) => controller.getHomepage(req));
  app.put("/homepage", (req) => controller.updateHomepage(req));
}
