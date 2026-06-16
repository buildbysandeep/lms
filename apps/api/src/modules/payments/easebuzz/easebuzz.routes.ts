/**
 * Easebuzz public routes — mounted at /api/payments/easebuzz.
 *
 *   POST /callback  → synchronous redirect (surl/furl) after hosted checkout
 *   POST /webhook   → asynchronous server-to-server notification (Easebuzz
 *                     dashboard "webhooks"); the authoritative, tab-independent
 *                     signal that recovers "paid but tab closed" cases
 *
 * Both funnel the provider payload through the same gateway.parseEvent →
 * payment.processEvent pipeline, so enrollment is finalised identically and
 * idempotently no matter which arrives first.
 */
import type { FastifyInstance } from "fastify";
import { env } from "../../../env.js";
import { EasebuzzGateway } from "./easebuzz.gateway.js";
import { processEvent } from "../payment.service.js";

const gateway = new EasebuzzGateway();

export async function easebuzzRoutes(app: FastifyInstance) {
  // Browser redirect after hosted checkout — verify, finalize, redirect to UI.
  app.post("/callback", async (request, reply) => {
    const body = (request.body ?? {}) as Record<string, string>;
    const event = gateway.parseEvent(body, { isWebhook: false });
    let paidOk = false;
    if (event) {
      const result = await processEvent(event, { source: "callback" });
      paidOk =
        result.ok && (result.outcome === "completed" || result.outcome === "already_completed");
    }
    const baseUi = env.STUDENT_WEB_ORIGIN.replace(/\/$/, "");
    const dest = paidOk
      ? `${baseUi}/my-courses?checkout=success`
      : `${baseUi}/my-courses?checkout=failed`;
    return reply.code(303).redirect(dest);
  });

  // Async webhook — Easebuzz posts transaction updates regardless of the user's
  // browser. This is what makes "paid but tab closed" enroll reliably.
  app.post("/webhook", async (request, reply) => {
    const body = (request.body ?? {}) as Record<string, string>;
    const event = gateway.parseEvent(body, { isWebhook: true });
    if (!event) return reply.code(400).send({ error: "INVALID_PAYLOAD" });
    const result = await processEvent(event, { source: "webhook" });
    if (!result.ok) return reply.code(400).send({ error: result.reason });
    return reply.code(200).send({ ok: true, outcome: result.outcome });
  });
}
