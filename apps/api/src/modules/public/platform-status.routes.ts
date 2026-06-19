import type { FastifyInstance } from "fastify";
import { getMaintenanceState } from "../../lib/maintenance.js";

export async function platformStatusRoutes(app: FastifyInstance) {
  app.get("/platform-status", async (request, reply) => {
    const state = await getMaintenanceState(request.headers.host);
    reply.header("Cache-Control", "public, max-age=5");
    return {
      maintenance: {
        enabled: state.enabled,
        enforced: state.enforced,
        message: state.message,
      },
      siteName: state.siteName,
      supportEmail: state.supportEmail,
    };
  });
}
