/**
 * Cloudflare Stream client — video transcoding + adaptive-bitrate (HLS/DASH)
 * delivery. https://developers.cloudflare.com/stream/
 *
 * Responsibilities centralised here:
 *   - create a resumable (tus) "direct creator upload" URL so large videos go
 *     client → Cloudflare directly (the API process never buffers the bytes)
 *   - poll a video's processing/encoding status
 *   - derive HLS/DASH manifest + thumbnail (poster) URLs
 *   - issue short-lived *signed* playback tokens for private videos
 *   - delete videos
 *   - verify inbound webhook signatures (so Cloudflare can notify us when
 *     encoding finishes instead of us polling)
 *
 * When Stream is not configured the client is disabled and callers fall back to
 * storing the raw uploaded file in R2 (served via the playback proxy).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env.js";

const API_BASE = "https://api.cloudflare.com/client/v4";

export const streamEnabled = Boolean(
  env.CF_STREAM_ACCOUNT_ID && env.CF_STREAM_API_TOKEN,
);

function accountId(): string {
  if (!env.CF_STREAM_ACCOUNT_ID) throw new Error("Cloudflare Stream is not configured");
  return env.CF_STREAM_ACCOUNT_ID;
}

function authHeaders(): Record<string, string> {
  return { Authorization: `Bearer ${env.CF_STREAM_API_TOKEN}` };
}

export type StreamVideoStatus = "pendingupload" | "downloading" | "queued" | "inprogress" | "ready" | "error";

export type StreamVideo = {
  uid: string;
  status: StreamVideoStatus;
  /** 0–100 encoding progress */
  pctComplete: number;
  readyToStream: boolean;
  durationSec: number | null;
  thumbnailUrl: string | null;
  hlsUrl: string | null;
  dashUrl: string | null;
  width: number | null;
  height: number | null;
  requireSignedURLs: boolean;
  errorReason?: string | null;
};

type CfEnvelope<T> = {
  success: boolean;
  errors?: Array<{ code: number; message: string }>;
  result?: T;
};

type CfStreamResult = {
  uid: string;
  status?: { state?: string; pctComplete?: string; errorReasonText?: string };
  readyToStream?: boolean;
  duration?: number;
  thumbnail?: string;
  playback?: { hls?: string; dash?: string };
  input?: { width?: number; height?: number };
  requireSignedURLs?: boolean;
};

function num(v: unknown): number | null {
  const n = typeof v === "string" ? Number.parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
}

function mapVideo(r: CfStreamResult): StreamVideo {
  const state = (r.status?.state ?? "queued") as StreamVideoStatus;
  return {
    uid: r.uid,
    status: state,
    pctComplete: Math.min(100, Math.max(0, Math.round(num(r.status?.pctComplete) ?? 0))),
    readyToStream: Boolean(r.readyToStream) || state === "ready",
    durationSec: r.duration && r.duration > 0 ? Math.round(r.duration) : null,
    thumbnailUrl: r.thumbnail ?? null,
    hlsUrl: r.playback?.hls ?? null,
    dashUrl: r.playback?.dash ?? null,
    width: r.input?.width ?? null,
    height: r.input?.height ?? null,
    requireSignedURLs: Boolean(r.requireSignedURLs),
    errorReason: r.status?.errorReasonText ?? null,
  };
}

/**
 * Create a resumable (tus) direct-creator-upload endpoint. The client uploads
 * straight to the returned `uploadUrl` using the tus protocol, which makes the
 * upload resumable across network failures. Returns the reserved video `uid`.
 */
export async function createDirectUpload(params: {
  maxDurationSec: number;
  requireSignedUrls?: boolean;
  name?: string;
  meta?: Record<string, string>;
}): Promise<{ uploadUrl: string; uid: string }> {
  const res = await fetch(`${API_BASE}/accounts/${accountId()}/stream/direct_upload`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({
      maxDurationSeconds: params.maxDurationSec,
      requireSignedURLs: params.requireSignedUrls ?? false,
      ...(params.meta || params.name
        ? { meta: { ...(params.name ? { name: params.name } : {}), ...(params.meta ?? {}) } }
        : {}),
    }),
  });
  const json = (await res.json()) as CfEnvelope<{ uploadURL: string; uid: string }>;
  if (!res.ok || !json.success || !json.result) {
    throw new Error(json.errors?.[0]?.message ?? "Failed to create Stream upload");
  }
  return { uploadUrl: json.result.uploadURL, uid: json.result.uid };
}

/** Fetch the current encoding status + derived URLs for a Stream video. */
export async function getVideo(uid: string): Promise<StreamVideo | null> {
  const res = await fetch(`${API_BASE}/accounts/${accountId()}/stream/${uid}`, {
    headers: authHeaders(),
  });
  if (res.status === 404) return null;
  const json = (await res.json()) as CfEnvelope<CfStreamResult>;
  if (!res.ok || !json.success || !json.result) return null;
  return mapVideo(json.result);
}

export async function deleteVideo(uid: string): Promise<void> {
  await fetch(`${API_BASE}/accounts/${accountId()}/stream/${uid}`, {
    method: "DELETE",
    headers: authHeaders(),
  }).catch(() => {});
}

/**
 * Build a customer-subdomain URL for a Stream resource when CF_STREAM_CUSTOMER_CODE
 * is set. Prefer the absolute URLs returned by the API; this is a fallback.
 */
export function customerUrl(uid: string, suffix: string): string | null {
  if (!env.CF_STREAM_CUSTOMER_CODE) return null;
  return `https://customer-${env.CF_STREAM_CUSTOMER_CODE}.cloudflarestream.com/${uid}/${suffix}`;
}

export function hlsUrlFor(uid: string): string | null {
  return customerUrl(uid, "manifest/video.m3u8");
}

export function thumbnailUrlFor(uid: string): string | null {
  return customerUrl(uid, "thumbnails/thumbnail.jpg");
}

/**
 * Issue a short-lived signed playback token for a private (requireSignedURLs)
 * video. Returns a token to append as `?token=` on the manifest, or null when
 * the video is public / signing is unavailable.
 */
export async function createSignedPlaybackToken(
  uid: string,
  ttlSec = env.MEDIA_SIGNING_TTL_SEC,
): Promise<string | null> {
  if (!streamEnabled) return null;
  const res = await fetch(`${API_BASE}/accounts/${accountId()}/stream/${uid}/token`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ exp: Math.floor(Date.now() / 1000) + ttlSec }),
  });
  const json = (await res.json()) as CfEnvelope<{ token: string }>;
  if (!res.ok || !json.success || !json.result) return null;
  return json.result.token;
}

/**
 * Verify a Cloudflare Stream webhook signature.
 * Header format: `time=<unix>,sig1=<hex hmac-sha256 of "<time>.<body>">`.
 */
export function verifyWebhookSignature(signatureHeader: string | undefined, rawBody: string): boolean {
  const secret = env.CF_STREAM_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    }),
  );
  const time = parts.time;
  const sig = parts.sig1;
  if (!time || !sig) return false;
  const expected = createHmac("sha256", secret).update(`${time}.${rawBody}`).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}
