/**
 * Gateway-agnostic payment abstraction.
 *
 * Every payment provider (Easebuzz today; Razorpay/Stripe/etc. tomorrow)
 * implements the `PaymentGateway` interface. The rest of the app only ever
 * talks to this interface via the registry in `gateway.registry.ts`, so adding
 * or switching providers never touches commerce/enrollment logic.
 *
 * Normalised transaction outcome used across the platform:
 */
export type NormalizedStatus = "success" | "failed" | "pending";

export type CheckoutSession = {
  /** Provider-hosted URL the browser is redirected to in order to pay. */
  paymentUrl: string;
  /** Provider transaction id we generated (our reference). */
  transactionId: string;
  /** Our internal Purchase row id. */
  purchaseId: string;
};

export type GatewayEvent = {
  /** Our Purchase id, recovered from the provider payload (e.g. a UDF / notes). */
  purchaseId?: string;
  /** Provider/our transaction id. */
  transactionId?: string;
  /** Normalised status. */
  status: NormalizedStatus;
  /** Amount actually paid, in cents (for amount-tamper checks). -1 if unknown. */
  paidCents: number;
  /** Card/UPI brand or bank label, if any. */
  paymentBrand?: string | null;
  /** Last-4 of card/instrument, if any. */
  paymentLast4?: string | null;
  /** Provider receipt URL, if any. */
  receiptUrl?: string | null;
  /** Raw provider payload for auditing/idempotency metadata. */
  raw: Record<string, unknown>;
  /** True when the payload's signature/hash verified. */
  verified: boolean;
};

export interface PaymentGateway {
  /** Stable provider key persisted on Purchase.paymentProvider (e.g. "easebuzz"). */
  readonly id: string;
  /** Whether the gateway has the credentials/config it needs to operate. */
  isConfigured(): boolean;

  /**
   * Start a hosted-checkout session for a pending purchase.
   * Implementations create/reuse the Purchase row (status PENDING).
   */
  startCheckout(input: {
    studentId: string;
    courseId: string;
  }): Promise<CheckoutSession>;

  /**
   * Parse + verify a synchronous redirect (surl/furl) OR an async webhook body
   * into a normalised event. Returns null if the payload can't be parsed.
   */
  parseEvent(body: Record<string, string>, opts: { isWebhook: boolean }): GatewayEvent | null;

  /**
   * Reconciliation: ask the provider for the authoritative status of a purchase
   * (used by the background sweep for stale PENDING purchases).
   */
  fetchStatus(purchase: {
    id: string;
    transactionId: string;
    amountCents: number;
    studentEmail: string;
    studentPhone: string | null;
  }): Promise<{ status: NormalizedStatus; paidCents: number; raw: unknown } | null>;
}
