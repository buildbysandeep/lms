/**
 * Cloudflare Stream webhook — mounted at /api/media/stream.
 *
 *   POST /api/media/stream/webhook
 *
 * Cloudflare calls this when a video finishes (or fails) transcoding so we can
 * flip MediaAsset → READY and propagate the HLS/poster/duration onto lessons
 * without polling. The request is authenticated via an HMAC signature in the
 * `Webhook-Signature` header (verified against CF_STREAM_WEBHOOK_SECRET) using
 * the raw request body.
 */
import type { FastifyInstance } from "fastify";
import { verifyWebhookSignature } from "../../lib/stream.js";
import { handleStreamWebhook } from "../../lib/media.js";

export async function streamWebhookRoutes(app: FastifyInstance) {
  // Capture the raw JSON body so the signature can be verified byte-for-byte.
  app.addContentTypeParser(
    "application/json",
    { parseAs: "string" },
    (_req, body, done) => {
      try {
        const parsed = body ? JSON.parse(body as string) : {};
        (parsed as { __raw?: string }).__raw = body as string;
        done(null, parsed);
      } catch (err) {
        done(err as Error, undefined);
      }
    },
  );

  app.post("/webhook", async (request, reply) => {
    const body = (request.body ?? {}) as { uid?: string; __raw?: string };
    const raw = body.__raw ?? JSON.stringify(body);
    const sig = request.headers["webhook-signature"] as string | undefined;

    if (!verifyWebhookSignature(sig, raw)) {
      return reply.code(401).send({ error: "INVALID_SIGNATURE" });
    }

    await handleStreamWebhook({ uid: body.uid });
    return reply.code(200).send({ ok: true });
  });
}
