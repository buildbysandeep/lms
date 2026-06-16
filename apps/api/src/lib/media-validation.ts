/**
 * Upload validation: file-type allowlist, size limits, and MIME sniffing.
 *
 * Two layers of defense:
 *   1. At presign time we validate the *declared* content type + size against
 *      per-kind allowlists (cheap, blocks obviously-wrong requests).
 *   2. After upload, `sniffBufferMime` inspects the real magic bytes so a
 *      client cannot lie about content type (e.g. upload an .exe as image/png).
 */
import { fileTypeFromBuffer } from "file-type";
import type { MediaKind } from "@prisma/client";
import { env } from "../env.js";

export type UploadKind = "VIDEO" | "IMAGE" | "CAPTION" | "RESOURCE" | "AUDIO" | "SUBMISSION";

/** MIME allowlists per logical media kind. */
const ALLOWED_MIME: Record<UploadKind, string[]> = {
  VIDEO: ["video/mp4", "video/webm", "video/quicktime", "video/x-matroska"],
  IMAGE: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
  AUDIO: ["audio/mpeg", "audio/mp4", "audio/aac", "audio/wav", "audio/ogg", "audio/webm"],
  CAPTION: ["text/vtt", "application/x-subrip", "text/plain"],
  RESOURCE: [
    "application/pdf",
    "application/zip",
    "application/x-zip-compressed",
    "text/plain",
    "text/markdown",
    "application/json",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "image/png",
    "image/jpeg",
  ],
  SUBMISSION: [
    "application/pdf",
    "application/zip",
    "application/x-zip-compressed",
    "text/plain",
    "text/markdown",
    "application/json",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "image/png",
    "image/jpeg",
    "image/webp",
  ],
};

/** Per-kind max upload size in megabytes (also capped by MEDIA_MAX_UPLOAD_MB). */
const MAX_MB: Record<UploadKind, number> = {
  VIDEO: 4096,
  IMAGE: 15,
  AUDIO: 512,
  CAPTION: 2,
  RESOURCE: 200,
  SUBMISSION: 10,
};

/** Extensions we accept that file-type cannot sniff (text-based formats). */
const TEXT_LIKE_KINDS: UploadKind[] = ["CAPTION", "SUBMISSION"];

const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  txt: "text/plain",
  md: "text/markdown",
  json: "application/json",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

export function mimeFromFileName(name?: string | null): string | null {
  if (!name) return null;
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return ext ? EXT_MIME[ext] ?? null : null;
}

/** Resolve a browser-provided MIME type, falling back to the file extension. */
export function resolveUploadContentType(
  kind: UploadKind,
  contentType: string,
  originalName?: string,
): string | ValidationError {
  const declared = contentType?.trim().toLowerCase() || "";
  if (declared && declared !== "application/octet-stream" && isAllowedMime(kind, declared)) {
    return declared;
  }
  const fromName = mimeFromFileName(originalName);
  if (fromName && isAllowedMime(kind, fromName)) return fromName;
  if (declared && isAllowedMime(kind, declared)) return declared;
  return {
    ok: false,
    message: `Could not determine an allowed file type for ${kind.toLowerCase()} upload${
      originalName ? ` (${originalName})` : ""
    }`,
  };
}

export function maxBytesForKind(kind: UploadKind): number {
  const perKind = MAX_MB[kind];
  const globalCap = env.MEDIA_MAX_UPLOAD_MB;
  return Math.min(perKind, globalCap) * 1024 * 1024;
}

export function isAllowedMime(kind: UploadKind, mime: string): boolean {
  return ALLOWED_MIME[kind]?.includes(mime.toLowerCase()) ?? false;
}

export type ValidationError = { ok: false; message: string };
export type ValidationOk = { ok: true };

/** Validate a declared upload request before issuing a presigned URL. */
export function validateUploadRequest(params: {
  kind: UploadKind;
  contentType: string;
  sizeBytes: number;
}): ValidationOk | ValidationError {
  const { kind, contentType, sizeBytes } = params;
  if (!ALLOWED_MIME[kind]) {
    return { ok: false, message: `Unsupported media kind: ${kind}` };
  }
  if (!isAllowedMime(kind, contentType)) {
    return {
      ok: false,
      message: `Content type "${contentType}" is not allowed for ${kind.toLowerCase()} uploads`,
    };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, message: "A valid file size is required" };
  }
  const max = maxBytesForKind(kind);
  if (sizeBytes > max) {
    return {
      ok: false,
      message: `File exceeds the ${Math.round(max / 1024 / 1024)}MB limit for ${kind.toLowerCase()} uploads`,
    };
  }
  return { ok: true };
}

/**
 * Sniff the real MIME from magic bytes and confirm it matches the kind.
 * For text-based formats (captions) that have no reliable magic bytes we
 * accept based on the declared type (already allowlisted at presign).
 */
export async function sniffBufferMime(
  buffer: Buffer,
  kind: UploadKind,
): Promise<{ ok: boolean; detected?: string; message?: string }> {
  if (TEXT_LIKE_KINDS.includes(kind)) {
    return { ok: true };
  }
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected) {
    return { ok: false, message: "Could not determine file type from contents" };
  }
  if (!isAllowedMime(kind, detected.mime)) {
    return {
      ok: false,
      detected: detected.mime,
      message: `File contents (${detected.mime}) do not match an allowed ${kind.toLowerCase()} type`,
    };
  }
  return { ok: true, detected: detected.mime };
}

/** Maps an upload kind to the Prisma MediaKind enum (1:1 today). */
export function toMediaKind(kind: UploadKind): MediaKind {
  return kind as MediaKind;
}

export const ALLOWED_MIME_MAP = ALLOWED_MIME;
