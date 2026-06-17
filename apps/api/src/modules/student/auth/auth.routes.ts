import type { FastifyInstance } from "fastify";
import * as controller from "./auth.controller.js";

export async function studentAuthRoutes(app: FastifyInstance) {
  app.post("/login", (req, reply) => controller.login(app, req, reply));
  app.post("/login/2fa", (req, reply) => controller.login2fa(app, req, reply));
  app.post("/signup", (req, reply) => controller.signup(app, req, reply));
  app.get("/me", { onRequest: [app.requireStudent] }, (req) => controller.me(req));
  app.post("/logout", { onRequest: [app.requireStudent] }, (req) => controller.logout(req));
  app.post("/change-password", { onRequest: [app.requireStudent] }, (req) =>
    controller.changePassword(req),
  );

  // Email verification (public verify, authed resend) + password reset (public).
  app.post("/verify-email", (req) => controller.verifyEmailHandler(req));
  app.post("/resend-verification", { onRequest: [app.requireStudent] }, (req) =>
    controller.resendVerification(req),
  );
  app.post("/forgot-password", (req) => controller.forgotPassword(req));
  app.post("/reset-password", (req) => controller.resetPasswordHandler(req));
}
