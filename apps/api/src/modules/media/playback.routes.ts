/**
 * Playback proxy — mounted at /api/media.
 *
 *   GET /api/media/playback/:token
 *
 * Streams a *private* R2 object to an enrolled student (or previewing teacher).
 * Access is granted by a short-lived HMAC playback token issued server-side in
 * the lesson service after an enrollment/preview check — credentials never
 * touch the client and no permanent URL is exposed. Supports HTTP Range so the
 * browser <video> element can seek/scrub.
 */
import type { FastifyInstance } from "fastify";
import { verifyPlaybackToken } from "../../lib/signed-media.js";
import { getObjectStream } from "../../lib/storage.js";
import { unauthorized, notFound } from "../../lib/errors.js";

export async function playbackRoutes(app: FastifyInstance) {
  app.get("/playback/:token", async (request, reply) => {
    const { token } = request.params as { token: string };
    const claims = verifyPlaybackToken(token);
    if (!claims) throw unauthorized("Invalid or expired playback token");

    const range = (request.headers["range"] as string | undefined) ?? undefined;
    const obj = await getObjectStream(claims.key, range);
    if (!obj) throw notFound("Media not found");

    reply.code(obj.statusCode);
    if (obj.contentType) reply.header("Content-Type", obj.contentType);
    if (obj.acceptRanges) reply.header("Accept-Ranges", obj.acceptRanges);
    if (obj.contentRange) reply.header("Content-Range", obj.contentRange);
    if (typeof obj.contentLength === "number") {
      reply.header("Content-Length", String(obj.contentLength));
    }
    // Allow the browser to cache within the token's lifetime; objects are immutable.
    reply.header("Cache-Control", "private, max-age=300");
    return reply.send(obj.body);
  });
}
