import type { FastifyInstance } from "fastify";
import * as controller from "./certificates.controller.js";

export async function studentCertificatesRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireStudent);
  app.get("/", (req) => controller.list(req));
  app.get("/:id/pdf", (req, reply) => controller.downloadPdf(req, reply));
  app.get("/:id", (req) => controller.get(req));
}
