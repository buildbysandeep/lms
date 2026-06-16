/**
 * Payments module — registers each gateway's public routes under its own
 * namespaced prefix so providers stay isolated and swappable.
 *
 *   /api/payments/easebuzz/callback
 *   /api/payments/easebuzz/webhook
 *   (future) /api/payments/razorpay/webhook ...
 */
import type { FastifyInstance } from "fastify";
import { easebuzzRoutes } from "./easebuzz/easebuzz.routes.js";

export async function registerPaymentRoutes(app: FastifyInstance) {
  await app.register(easebuzzRoutes, { prefix: "/api/payments/easebuzz" });
  // await app.register(razorpayRoutes, { prefix: "/api/payments/razorpay" }); // future
}
