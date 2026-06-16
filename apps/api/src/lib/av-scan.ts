/**
 * Malware / antivirus scanning hook.
 *
 * Designed to be pluggable: when AV_SCAN_URL is configured, uploaded objects
 * are submitted to a REST scanning service (e.g. a ClamAV REST wrapper such as
 * clamav-rest, or a commercial scanner). The service is expected to accept a
 * JSON body describing the object and return a verdict.
 *
 * When AV_SCAN_URL is not set, scanning is skipped and objects are treated as
 * clean (suitable for development); production deployments should configure a
 * real scanner.
 */
import { env } from "../env.js";

export type ScanVerdict =
  | { status: "clean" }
  | { status: "infected"; signature?: string }
  | { status: "skipped" }
  | { status: "error"; message: string };

export const avScanningConfigured = Boolean(env.AV_SCAN_URL);

/**
 * Submit an object for scanning. The scanner receives the bucket/key (and an
 * optional short-lived download URL) so it can fetch and inspect the bytes
 * itself — avoiding streaming large videos through the API process.
 */
export async function scanObject(params: {
  key: string;
  bucket: string;
  downloadUrl?: string;
  contentType: string;
  sizeBytes: number;
}): Promise<ScanVerdict> {
  if (!env.AV_SCAN_URL) return { status: "skipped" };

  try {
    const res = await fetch(env.AV_SCAN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.AV_SCAN_TOKEN ? { Authorization: `Bearer ${env.AV_SCAN_TOKEN}` } : {}),
      },
      body: JSON.stringify({
        key: params.key,
        bucket: params.bucket,
        url: params.downloadUrl,
        contentType: params.contentType,
        sizeBytes: params.sizeBytes,
      }),
    });

    if (!res.ok) {
      return { status: "error", message: `Scanner returned ${res.status}` };
    }

    const data = (await res.json()) as {
      clean?: boolean;
      infected?: boolean;
      signature?: string;
      status?: string;
    };

    if (data.infected || data.status === "infected") {
      return { status: "infected", signature: data.signature };
    }
    if (data.clean || data.status === "clean") {
      return { status: "clean" };
    }
    return { status: "error", message: "Unrecognized scanner response" };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Scan failed" };
  }
}
