import type { FastifyInstance } from "fastify";
import { getPlatformSeoSettings } from "../../lib/platform-settings.js";

export async function publicSeoRoutes(app: FastifyInstance) {
  app.get("/seo", async (_request, reply) => {
    const seo = await getPlatformSeoSettings();
    reply.header("Cache-Control", "public, max-age=60");
    return seo;
  });
}
