/**
 * Payment gateway registry.
 *
 * Central place to register providers and select the active one. To switch to
 * Razorpay/Stripe later, add an adapter implementing PaymentGateway, register
 * it here, and set PAYMENT_GATEWAY env — no commerce/enrollment changes needed.
 */
import { env } from "../../env.js";
import type { PaymentGateway } from "./gateway.types.js";
import { EasebuzzGateway } from "./easebuzz/easebuzz.gateway.js";

const easebuzz = new EasebuzzGateway();

/** All known gateways, keyed by their stable id. */
const REGISTRY: Record<string, PaymentGateway> = {
  [easebuzz.id]: easebuzz,
  // razorpay: new RazorpayGateway(),  // ← future
};

/** Look up a gateway by id (e.g. from Purchase.paymentProvider). */
export function getGateway(id: string | null | undefined): PaymentGateway | null {
  if (!id) return null;
  return REGISTRY[id] ?? null;
}

/**
 * The currently active gateway used to START new checkouts. Controlled by the
 * PAYMENT_GATEWAY env var (defaults to easebuzz), and must be configured.
 */
export function getActiveGateway(): PaymentGateway | null {
  const preferred = env.PAYMENT_GATEWAY || easebuzz.id;
  const gw = REGISTRY[preferred];
  if (gw && gw.isConfigured()) return gw;
  // Fall back to any configured gateway.
  return Object.values(REGISTRY).find((g) => g.isConfigured()) ?? null;
}

export function listGateways(): PaymentGateway[] {
  return Object.values(REGISTRY);
}
