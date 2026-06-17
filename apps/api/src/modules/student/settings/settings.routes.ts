import type { FastifyInstance } from "fastify";
import * as controller from "./settings.controller.js";

export async function studentSettingsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/", (req) => controller.get(req));
  app.patch("/profile", (req) => controller.updateProfile(req));
  app.patch("/notifications", (req) => controller.updateNotifications(req));
  app.post("/payment-methods", (req) => controller.addPaymentMethod(req));
  app.delete("/payment-methods/:id", (req) => controller.removePaymentMethod(req));
  app.post("/payment-methods/:id/default", (req) => controller.setDefaultPaymentMethod(req));
  app.post("/subscription", (req) => controller.setSubscription(req));
  app.patch("/security", (req) => controller.updateSecurity(req));
}
