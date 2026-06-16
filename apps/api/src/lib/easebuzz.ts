import { createHash, timingSafeEqual } from "node:crypto";

export type EasebuzzEnv = "test" | "prod" | "dev" | "local";

export function easebuzzBaseUrl(env: EasebuzzEnv): string {
  switch (env) {
    case "prod":
      return "https://pay.easebuzz.in/";
    case "dev":
      return "https://devpay.easebuzz.in/";
    case "local":
      return "http://localhost:8005/";
    default:
      return "https://testpay.easebuzz.in/";
  }
}

/** Hash for initiateLink — sequence: key|txnid|amount|productinfo|firstname|email|udf1..udf10|salt */
export function easebuzzInitiateHash(
  params: Record<string, string>,
  salt: string,
): string {
  const seq = [
    "key",
    "txnid",
    "amount",
    "productinfo",
    "firstname",
    "email",
    "udf1",
    "udf2",
    "udf3",
    "udf4",
    "udf5",
    "udf6",
    "udf7",
    "udf8",
    "udf9",
    "udf10",
  ] as const;
  let h = "";
  for (const k of seq) {
    h += params[k] ?? "";
    h += "|";
  }
  h += salt;
  return createHash("sha512").update(h).digest("hex").toLowerCase();
}

/** Reverse hash for surl/furl response verification */
export function easebuzzVerifyResponseHash(response: Record<string, string>, salt: string): boolean {
  const expected = response.hash?.toLowerCase();
  if (!expected) return false;
  const order = [
    "udf10",
    "udf9",
    "udf8",
    "udf7",
    "udf6",
    "udf5",
    "udf4",
    "udf3",
    "udf2",
    "udf1",
    "email",
    "firstname",
    "productinfo",
    "amount",
    "txnid",
    "key",
  ] as const;
  let rev = `${salt}|${response.status ?? ""}`;
  for (const k of order) {
    rev += "|";
    rev += response[k] ?? "";
  }
  const calc = createHash("sha512").update(rev).digest("hex").toLowerCase();
  return timingSafeEqualHex(calc, expected);
}

/** Constant-time comparison of two hex strings (avoids signature timing leaks). */
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export type InitiateLinkResult =
  | { ok: true; accessKey: string; payUrl: string }
  | { ok: false; message: string; raw?: unknown };

export async function easebuzzInitiateLink(
  baseUrl: string,
  fields: Record<string, string>,
  salt: string,
): Promise<InitiateLinkResult> {
  const hash = easebuzzInitiateHash(fields, salt);
  const body = new URLSearchParams({ ...fields, hash });
  const res = await fetch(`${baseUrl}payment/initiateLink`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/36.0.1985.125 Safari/537.36",
    },
    body,
  });
  const text = await res.text();
  let json: { status?: number; data?: string; error_message?: string };
  try {
    json = JSON.parse(text) as typeof json;
  } catch {
    return { ok: false, message: `Invalid JSON from Easebuzz: ${text.slice(0, 200)}` };
  }
  if (json.status !== 1 || !json.data) {
    return {
      ok: false,
      message: json.error_message ?? json.data ?? "Easebuzz initiate failed",
      raw: json,
    };
  }
  const accessKey = json.data;
  return { ok: true, accessKey, payUrl: `${baseUrl}pay/${accessKey}` };
}

export function formatEasebuzzAmount(priceCents: number): string {
  const major = priceCents / 100;
  return major % 1 === 0 ? major.toFixed(1) : major.toFixed(2);
}

/** Easebuzz expects exactly 10-digit phone */
export function formatEasebuzzPhone(raw: string | null | undefined): string {
  const digits = (raw ?? "").replace(/\D/g, "").slice(-10);
  if (digits.length === 10) return digits;
  return "9999999999";
}

/**
 * Transaction (status) API — used for reconciliation: ask Easebuzz for the
 * authoritative state of a transaction we initiated. Request hash sequence:
 *   key|txnid|amount|email|phone|salt
 * Endpoint: {base}transaction/v1/retrieve
 */
export type EasebuzzTxnStatus = {
  ok: boolean;
  /** Normalized lowercase status, e.g. "success" | "failure" | "pending" | "usercancelled" */
  status?: string;
  /** Amount in major units returned by the gateway (string), if present. */
  amount?: string;
  raw?: unknown;
  message?: string;
};

export async function easebuzzTransactionStatus(
  baseUrl: string,
  params: { key: string; txnid: string; amount: string; email: string; phone: string },
  salt: string,
): Promise<EasebuzzTxnStatus> {
  const { key, txnid, amount, email, phone } = params;
  const hash = createHash("sha512")
    .update(`${key}|${txnid}|${amount}|${email}|${phone}|${salt}`)
    .digest("hex")
    .toLowerCase();
  const body = new URLSearchParams({ key, txnid, amount, email, phone, hash });
  let res: Response;
  try {
    res = await fetch(`${baseUrl}transaction/v1/retrieve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
    });
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Network error" };
  }
  const text = await res.text();
  let json: { status?: unknown; msg?: unknown; data?: unknown };
  try {
    json = JSON.parse(text) as typeof json;
  } catch {
    return { ok: false, message: `Invalid JSON from Easebuzz: ${text.slice(0, 200)}` };
  }
  // Response shapes vary; `msg` may be an object (found) or string (error).
  const msg = (json.msg ?? json.data) as Record<string, unknown> | string | undefined;
  if (!msg || typeof msg === "string") {
    return { ok: false, message: typeof msg === "string" ? msg : "Transaction not found", raw: json };
  }
  const statusRaw = (msg.status ?? msg.txn_status) as string | undefined;
  const amt = (msg.amount ?? msg.net_amount_debit) as string | number | undefined;
  return {
    ok: true,
    status: statusRaw ? String(statusRaw).toLowerCase() : undefined,
    amount: amt != null ? String(amt) : undefined,
    raw: json,
  };
}

