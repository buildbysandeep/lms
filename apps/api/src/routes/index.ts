import type { FastifyInstance } from "fastify";
import { registerAdminModules } from "../modules/admin/index.js";
import { registerTeacherModules } from "../modules/teacher/index.js";
import { registerStudentModules } from "../modules/student/index.js";
import { registerPaymentRoutes } from "../modules/payments/index.js";
import { publicCertificateRoutes } from "../modules/public/certificates.routes.js";
import { platformStatusRoutes } from "../modules/public/platform-status.routes.js";
import { publicSeoRoutes } from "../modules/public/seo.routes.js";
import { mediaRoutes } from "../modules/media/media.routes.js";
import { playbackRoutes } from "../modules/media/playback.routes.js";
import { streamWebhookRoutes } from "../modules/media/webhook.routes.js";

export async function registerRoutes(app: FastifyInstance) {
  await registerAdminModules(app);
  await registerTeacherModules(app);
  await registerStudentModules(app);
  // Per-gateway payment routes (callback + webhook), namespaced by provider.
  await registerPaymentRoutes(app);
  await app.register(publicCertificateRoutes, { prefix: "/api/public" });
  await app.register(platformStatusRoutes, { prefix: "/api/public" });
  await app.register(publicSeoRoutes, { prefix: "/api/public" });
  // Authenticated upload lifecycle + public token-gated playback proxy.
  await app.register(mediaRoutes, { prefix: "/api/media" });
  await app.register(playbackRoutes, { prefix: "/api/media" });
  // Cloudflare Stream webhook (own prefix → scoped raw-body parser).
  await app.register(streamWebhookRoutes, { prefix: "/api/media/stream" });
}
