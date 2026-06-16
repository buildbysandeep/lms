import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env.js";

/**
 * Two signing mechanisms live here:
 *
 *  1. `signMediaUrl` — legacy: appends HMAC query params to an absolute media
 *     URL that already lives under MEDIA_SIGNING_BASE_URL (e.g. a CDN that
 *     validates the signature at the edge).
 *
 *  2. `signPlaybackToken` / `verifyPlaybackToken` — preferred: signs a token
 *     binding {mediaKey, lessonId, studentId, exp} so the API playback proxy
 *     (`/api/media/playback/...`) can authorize streaming of a *private* R2
 *     object without exposing bucket credentials or a permanent URL.
 */

// ---------------------------------------------------------------------------
// Legacy absolute-URL signing (kept for backward compatibility)
// ---------------------------------------------------------------------------

export function signMediaUrl(rawUrl: string, lessonId: string, studentId: string): string {
  const base = env.MEDIA_SIGNING_BASE_URL?.replace(/\/$/, "");
  const secret = env.MEDIA_SIGNING_SECRET;
  if (!base || !secret || !rawUrl.startsWith(base)) {
    return rawUrl;
  }
  const exp = Math.floor(Date.now() / 1000) + env.MEDIA_SIGNING_TTL_SEC;
  const msg = `${lessonId}:${studentId}:${exp}`;
  const sig = createHmac("sha256", secret).update(msg).digest("base64url");
  const u = new URL(rawUrl);
  u.searchParams.set("exp", String(exp));
  u.searchParams.set("sig", sig);
  return u.toString();
}

/** Validate signed URL query params (for an edge/CDN-style media proxy). */
export function verifyMediaSignature(
  lessonId: string,
  studentId: string,
  expStr: string,
  sig: string,
): boolean {
  const secret = env.MEDIA_SIGNING_SECRET;
  if (!secret) return false;
  const exp = Number.parseInt(expStr, 10);
  if (Number.isNaN(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const msg = `${lessonId}:${studentId}:${exp}`;
  const expected = createHmac("sha256", secret).update(msg).digest("base64url");
  return safeEqual(sig, expected);
}

// ---------------------------------------------------------------------------
// Playback token signing for the R2 streaming proxy
// ---------------------------------------------------------------------------

function signingSecret(): string {
  // Falls back to JWT_SECRET so the proxy still works when MEDIA_SIGNING_SECRET
  // isn't separately provisioned.
  return env.MEDIA_SIGNING_SECRET || env.JWT_SECRET;
}

export type PlaybackClaims = {
  key: string;
  lessonId: string;
  subjectId: string; // studentId or teacherProfileId (preview)
  exp: number;
};

/**
 * Produces a compact `base64url(payload).base64url(sig)` token that grants
 * time-limited access to stream a specific object key.
 */
export function signPlaybackToken(claims: Omit<PlaybackClaims, "exp"> & { ttlSec?: number }): string {
  const exp = Math.floor(Date.now() / 1000) + (claims.ttlSec ?? env.MEDIA_SIGNING_TTL_SEC);
  const payload: PlaybackClaims = {
    key: claims.key,
    lessonId: claims.lessonId,
    subjectId: claims.subjectId,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", signingSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyPlaybackToken(token: string): PlaybackClaims | null {
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = createHmac("sha256", signingSecret()).update(encoded).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  let claims: PlaybackClaims;
  try {
    claims = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as PlaybackClaims;
  } catch {
    return null;
  }
  if (!claims.exp || claims.exp < Math.floor(Date.now() / 1000)) return null;
  return claims;
}

function safeEqual(a: string, b: string): boolean {
  try {
    const ab = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ab.length !== bb.length) return false;
    return timingSafeEqual(ab, bb);
  } catch {
    return false;
  }
}
