import type { FastifyInstance } from "fastify";
import * as controller from "./auth.controller.js";

export async function studentAuthRoutes(app: FastifyInstance) {
  app.post("/login", (req, reply) => controller.login(app, req, reply));
  app.post("/signup", (req, reply) => controller.signup(app, req, reply));
  app.get("/me", { onRequest: [app.requireStudent] }, (req) => controller.me(req));
  app.post("/logout", { onRequest: [app.requireStudent] }, (req) => controller.logout(req));
  app.post("/change-password", { onRequest: [app.requireStudent] }, (req) =>
    controller.changePassword(req),
  );
}
