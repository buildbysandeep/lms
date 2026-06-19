import fp from "fastify-plugin";
import type { FastifyReply, FastifyRequest } from "fastify";
import {
  getMaintenanceState,
  isMaintenanceExemptPath,
  isStudentOrTeacherApiPath,
} from "../lib/maintenance.js";

export default fp(async (app) => {
  app.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
    const path = request.url.split("?")[0] ?? request.url;
    if (isMaintenanceExemptPath(path)) return;
    if (!isStudentOrTeacherApiPath(path)) return;

    const state = await getMaintenanceState(request.headers.host);
    if (!state.enforced) return;

    reply.code(503).send({
      error: "MAINTENANCE",
      message: state.message,
      maintenance: true,
      siteName: state.siteName,
      supportEmail: state.supportEmail,
    });
  });
});
