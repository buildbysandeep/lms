import type { FastifyInstance } from "fastify";
import * as controller from "./help.controller.js";

export async function studentHelpRoutes(app: FastifyInstance) {
  app.get("/", (req) => controller.home(req));
  app.get("/articles/:slug", (req) => controller.getArticle(req));
  app.post("/tickets", { onRequest: [app.requireStudent] }, (req) => controller.submitTicket(req));
  app.get("/tickets", { onRequest: [app.requireStudent] }, (req) => controller.listTickets(req));
}
