import type { FastifyInstance } from "fastify";
import * as controller from "./earnings.controller.js";

export async function teacherEarningsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);
  app.get("/", (req) => controller.overview(req));
  app.get("/payouts", (req) => controller.payouts(req));
  app.post("/payouts/request", (req) => controller.requestPayout(req));
}
