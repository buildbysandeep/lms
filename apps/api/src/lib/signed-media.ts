import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env.js";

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

/** Validate signed URL query params (for future media proxy routes). */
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
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}
