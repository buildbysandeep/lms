import type { FastifyInstance } from "fastify";
import * as controller from "./auth.controller.js";

export async function teacherAuthRoutes(app: FastifyInstance) {
  app.post("/apply/send-code", (req) => controller.applySendCode(req));
  app.post("/apply/verify-code", (req) => controller.applyVerifyCode(app, req));
  app.post("/apply", (req, reply) => controller.apply(app, req, reply));
  app.post("/login", (req, reply) => controller.login(app, req, reply));
  app.post("/login/2fa", (req, reply) => controller.login2fa(app, req, reply));
  app.get("/me", { onRequest: [app.requireTeacher] }, (req) => controller.me(req));
  app.post("/logout", { onRequest: [app.requireTeacher] }, (req) => controller.logout(req));

  app.post("/verify-email", (req) => controller.verifyEmailHandler(req));
  app.post("/resend-verification", { onRequest: [app.requireTeacher] }, (req) =>
    controller.resendVerification(req),
  );
  app.post("/forgot-password", (req) => controller.forgotPassword(req));
  app.post("/reset-password", (req) => controller.resetPasswordHandler(req));
  app.post("/change-password", { onRequest: [app.requireTeacher] }, (req) =>
    controller.changePassword(req),
  );
}
