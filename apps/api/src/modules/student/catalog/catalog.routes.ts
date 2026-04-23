import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import * as controller from "./catalog.controller.js";

async function optionalAuth(app: FastifyInstance, req: FastifyRequest, _reply: FastifyReply) {
  const auth = req.headers.authorization;
  if (!auth) return;
  try {
    await app.authenticate(req, _reply);
  } catch {
    /* optional */
  }
}

export async function studentCatalogRoutes(app: FastifyInstance) {
  app.get("/categories", (req) => controller.listCategories());
  app.get("/courses", { onRequest: [(req, reply) => optionalAuth(app, req, reply)] }, (req) =>
    controller.listCourses(req),
  );
  app.get(
    "/courses/:slug",
    { onRequest: [(req, reply) => optionalAuth(app, req, reply)] },
    (req) => controller.getCourseBySlug(req),
  );
  app.post("/courses/:id/enroll", { onRequest: [app.requireStudent] }, (req) =>
    controller.enroll(req),
  );
}
