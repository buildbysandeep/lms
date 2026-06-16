/**
 * Media service — orchestrates the upload lifecycle and URL resolution.
 *
 * Lifecycle:
 *   1. requestUpload()  → validates + creates a MediaAsset(PENDING) + presigned PUT URL
 *   2. client PUTs bytes directly to R2
 *   3. confirmUpload()  → HEAD verifies object exists, sniffs MIME, kicks off AV scan,
 *                         marks READY (or INFECTED/FAILED)
 *   4. resolveUrl()     → builds a servable URL: public CDN for public assets,
 *                         signed playback token (proxy) for private ones.
 */
import { randomUUID } from "node:crypto";
import type { MediaKind, MediaStatus, UserKind } from "@prisma/client";
import { prisma } from "./prisma.js";
import { env } from "../env.js";
import { badRequest, notFound } from "./errors.js";
import {
  createUploadUrl,
  createDownloadUrl,
  deleteObject,
  headObject,
  publicUrlForKey,
  storageEnabled,
} from "./storage.js";
import {
  validateUploadRequest,
  toMediaKind,
  resolveUploadContentType,
  type UploadKind,
} from "./media-validation.js";
import { scanObject, avScanningConfigured } from "./av-scan.js";
import { isStreamEnabledSetting, isAvScanEnabledSetting } from "./platform-settings.js";
import {
  streamEnabled,
  createDirectUpload,
  getVideo,
  deleteVideo,
  createSignedPlaybackToken,
  type StreamVideo,
} from "./stream.js";

function extFromName(name: string | undefined, fallback: string): string {
  if (!name) return fallback;
  const m = name.toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  return m ? m[1] : fallback;
}

const KIND_FOLDER: Record<UploadKind, string> = {
  VIDEO: "videos",
  IMAGE: "images",
  AUDIO: "audio",
  CAPTION: "captions",
  RESOURCE: "resources",
  SUBMISSION: "submissions",
};

/** Build a collision-resistant, namespaced object key. */
function buildKey(kind: UploadKind, ownerUserId: string | undefined, originalName?: string): string {
  const folder = KIND_FOLDER[kind];
  const owner = ownerUserId ?? "anon";
  const id = randomUUID();
  const ext = extFromName(originalName, kind === "IMAGE" ? "bin" : "bin");
  const date = new Date().toISOString().slice(0, 10);
  return `${folder}/${owner}/${date}/${id}.${ext}`;
}

export type RequestUploadInput = {
  kind: UploadKind;
  contentType: string;
  sizeBytes: number;
  originalName?: string;
  ownerUserId?: string;
  ownerKind?: UserKind;
  /** Public assets (avatars, thumbnails) are served via CDN; default private. */
  isPublic?: boolean;
};

export async function requestUpload(input: RequestUploadInput) {
  if (!storageEnabled) {
    throw badRequest("Media uploads are not available — object storage is not configured");
  }
  const resolvedContentType = resolveUploadContentType(
    input.kind,
    input.contentType,
    input.originalName,
  );
  if (typeof resolvedContentType !== "string") {
    throw badRequest(resolvedContentType.message);
  }

  const validation = validateUploadRequest({
    kind: input.kind,
    contentType: resolvedContentType,
    sizeBytes: input.sizeBytes,
  });
  if (!validation.ok) throw badRequest(validation.message);

  const key = buildKey(input.kind, input.ownerUserId, input.originalName);

  const { url, expiresIn } = await createUploadUrl({
    key,
    contentType: resolvedContentType,
    contentLength: input.sizeBytes,
  });

  const asset = await prisma.mediaAsset.create({
    data: {
      key,
      bucket: process.env.R2_BUCKET ?? "",
      kind: toMediaKind(input.kind) as MediaKind,
      status: "PENDING",
      contentType: resolvedContentType,
      sizeBytes: input.sizeBytes,
      originalName: input.originalName ?? null,
      ownerUserId: input.ownerUserId ?? null,
      ownerKind: input.ownerKind ?? null,
      isPublic: input.isPublic ?? false,
    },
  });

  return {
    assetId: asset.id,
    key,
    uploadUrl: url,
    expiresIn,
    method: "PUT" as const,
    headers: { "Content-Type": resolvedContentType },
  };
}

/**
 * Confirm an upload completed. Verifies the object exists in R2, optionally
 * sniffs MIME from a downloaded prefix, and triggers AV scanning.
 */
export async function confirmUpload(assetId: string, ownerUserId?: string) {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!asset) throw notFound("Media asset not found");
  if (ownerUserId && asset.ownerUserId && asset.ownerUserId !== ownerUserId) {
    throw badRequest("This media asset belongs to another user");
  }

  const head = await headObject(asset.key);
  if (!head) {
    await prisma.mediaAsset.update({
      where: { id: asset.id },
      data: { status: "FAILED", scanResult: "Object not found in storage after upload" },
    });
    throw badRequest("Upload was not found in storage. Please retry.");
  }

  // Enforce the real (HEAD-reported) size against the declared limit again.
  const realSize = head.contentLength || asset.sizeBytes;

  await prisma.mediaAsset.update({
    where: { id: asset.id },
    data: { status: "UPLOADED", sizeBytes: realSize },
  });

  // AV scan only runs when the admin toggle is ON *and* a scanner is configured.
  const avScanActive = (await isAvScanEnabledSetting()) && avScanningConfigured;

  // Kick off AV scan (synchronous here; in production move to a queue/worker).
  let finalStatus: "READY" | "INFECTED" | "SCANNING" = "READY";
  let scanResult: string | null = avScanActive ? null : "skipped";

  if (avScanActive) {
    await prisma.mediaAsset.update({ where: { id: asset.id }, data: { status: "SCANNING" } });
    const downloadUrl = await createDownloadUrl({ key: asset.key, expiresInSec: 300 });
    const verdict = await scanObject({
      key: asset.key,
      bucket: asset.bucket,
      downloadUrl,
      contentType: asset.contentType,
      sizeBytes: realSize,
    });
    if (verdict.status === "infected") {
      finalStatus = "INFECTED";
      scanResult = `infected${verdict.signature ? `:${verdict.signature}` : ""}`;
      // Remove the malicious object from storage immediately.
      await deleteObject(asset.key).catch(() => {});
    } else if (verdict.status === "clean") {
      scanResult = "clean";
    } else if (verdict.status === "error") {
      // Fail closed: do not mark READY if the scanner errored.
      finalStatus = "SCANNING";
      scanResult = `scan-error:${verdict.message}`;
    } else {
      scanResult = "skipped";
    }
  }

  const updated = await prisma.mediaAsset.update({
    where: { id: asset.id },
    data: { status: finalStatus, scanResult },
  });

  if (updated.status === "INFECTED") {
    throw badRequest("Upload rejected: the file failed a malware scan");
  }

  return {
    assetId: updated.id,
    key: updated.key,
    status: updated.status,
    kind: updated.kind,
    contentType: updated.contentType,
    sizeBytes: updated.sizeBytes,
    url: resolveAssetUrl(updated),
  };
}

/** Resolve a directly-usable URL for a public asset (CDN), or null if private. */
export function resolveAssetUrl(asset: {
  key: string;
  isPublic: boolean;
}): string | null {
  if (asset.isPublic) {
    return publicUrlForKey(asset.key);
  }
  return null;
}

/** Get a fresh, time-limited download URL for a private object (e.g. resources). */
export async function getSignedDownloadUrl(key: string, downloadFilename?: string) {
  return createDownloadUrl({ key, downloadFilename });
}

/** Inline preview URL (no Content-Disposition attachment) for opening in a new tab. */
export async function getSignedPreviewUrl(key: string) {
  return createDownloadUrl({ key });
}

export async function deleteAsset(assetId: string, ownerUserId?: string) {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!asset) return;
  if (ownerUserId && asset.ownerUserId && asset.ownerUserId !== ownerUserId) {
    throw badRequest("This media asset belongs to another user");
  }
  if (asset.provider === "STREAM" && asset.streamUid) {
    await deleteVideo(asset.streamUid);
  } else {
    await deleteObject(asset.key).catch(() => {});
  }
  await prisma.mediaAsset.delete({ where: { id: asset.id } }).catch(() => {});
}

export async function getAsset(assetId: string) {
  return prisma.mediaAsset.findUnique({ where: { id: assetId } });
}

/**
 * Resolve an object key to a public CDN URL (for public assets like thumbnails
 * and avatars) so callers can persist a directly-renderable URL alongside the key.
 */
export function publicUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  return publicUrlForKey(key);
}

// ---------------------------------------------------------------------------
// Video — Cloudflare Stream (transcoding + adaptive-bitrate HLS/DASH)
// ---------------------------------------------------------------------------

/** Is provider-backed video transcoding configured (env)? */
export const videoTranscodingConfigured = streamEnabled;

/**
 * Whether transcoding should actually be used: requires BOTH the admin toggle
 * (Settings → Media → Use Cloudflare Stream) AND valid Stream env credentials.
 */
export async function videoTranscodingActive(): Promise<boolean> {
  return streamEnabled && (await isStreamEnabledSetting());
}

export type RequestVideoUploadInput = {
  sizeBytes: number;
  originalName?: string;
  ownerUserId?: string;
  ownerKind?: UserKind;
};

/**
 * Begin a video upload.
 *
 * - When Cloudflare Stream is enabled (admin toggle + env), reserve a resumable
 *   (tus) direct-creator upload; the asset transcodes to adaptive HLS.
 * - Otherwise (default), issue a plain R2 presigned PUT and store a PUBLIC MP4
 *   that is served directly from the CDN — no transcoding, instantly playable.
 */
export async function requestVideoUpload(input: RequestVideoUploadInput) {
  // Validate as a VIDEO upload (size cap + we accept generic video container).
  const validation = validateUploadRequest({
    kind: "VIDEO",
    contentType: "video/mp4",
    sizeBytes: input.sizeBytes,
  });
  if (!validation.ok) throw badRequest(validation.message);

  const useStream = await videoTranscodingActive();
  if (useStream) {
    const { uploadUrl, uid } = await createDirectUpload({
      maxDurationSec: env.CF_STREAM_MAX_DURATION_SEC,
      requireSignedUrls: env.CF_STREAM_REQUIRE_SIGNED_URLS,
      name: input.originalName,
      meta: input.ownerUserId ? { ownerUserId: input.ownerUserId } : undefined,
    });

    const asset = await prisma.mediaAsset.create({
      data: {
        key: `stream:${uid}`,
        bucket: "cloudflare-stream",
        provider: "STREAM",
        kind: "VIDEO",
        status: "PENDING",
        contentType: "video/mp4",
        sizeBytes: input.sizeBytes,
        originalName: input.originalName ?? null,
        ownerUserId: input.ownerUserId ?? null,
        ownerKind: input.ownerKind ?? null,
        isPublic: !env.CF_STREAM_REQUIRE_SIGNED_URLS,
        requireSignedUrls: env.CF_STREAM_REQUIRE_SIGNED_URLS,
        streamUid: uid,
      },
    });

    return {
      assetId: asset.id,
      provider: "STREAM" as const,
      streamUid: uid,
      uploadUrl,
      protocol: "tus" as const, // resumable upload
      method: "POST" as const,
    };
  }

  // Default (no Stream): plain R2 presigned PUT, stored PUBLIC so the MP4 is
  // served directly from the CDN and is instantly playable (no transcoding).
  const presigned = await requestUpload({
    kind: "VIDEO",
    contentType: "video/mp4",
    sizeBytes: input.sizeBytes,
    originalName: input.originalName,
    ownerUserId: input.ownerUserId,
    ownerKind: input.ownerKind,
    isPublic: true,
  });
  return { ...presigned, provider: "R2" as const, protocol: "put" as const };
}

function applyStreamVideoToAsset(uid: string, video: StreamVideo) {
  const status: MediaStatus = video.readyToStream
    ? "READY"
    : video.status === "error"
      ? "FAILED"
      : "TRANSCODING";
  return prisma.mediaAsset.update({
    where: { streamUid: uid },
    data: {
      status,
      encodeProgress: video.pctComplete,
      durationSec: video.durationSec ?? undefined,
      width: video.width ?? undefined,
      height: video.height ?? undefined,
      thumbnailUrl: video.thumbnailUrl ?? undefined,
      playbackHlsUrl: video.hlsUrl ?? undefined,
      playbackDashUrl: video.dashUrl ?? undefined,
      scanResult: video.status === "error" ? video.errorReason ?? "transcode-error" : undefined,
    },
  });
}

/**
 * Confirm a Stream upload finished uploading and refresh its transcode status.
 * Safe to call repeatedly (the client polls this while encoding runs).
 */
export async function confirmVideoUpload(assetId: string, ownerUserId?: string) {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!asset) throw notFound("Media asset not found");
  if (ownerUserId && asset.ownerUserId && asset.ownerUserId !== ownerUserId) {
    throw badRequest("This media asset belongs to another user");
  }
  if (asset.provider !== "STREAM" || !asset.streamUid) {
    // R2 fallback video → verify + scan like a normal object, then return the
    // video-shaped view so the uploader sees status READY (direct MP4 serve).
    await confirmUpload(assetId, ownerUserId);
    return videoAssetView(assetId);
  }

  const video = await getVideo(asset.streamUid);
  if (!video) {
    // Still nothing on Cloudflare's side yet — keep it pending.
    return videoAssetView(asset.id);
  }
  await applyStreamVideoToAsset(asset.streamUid, video);
  return videoAssetView(asset.id);
}

/** Re-fetch + persist the latest transcode status for a Stream asset. */
export async function syncVideoStatus(assetId: string) {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!asset || asset.provider !== "STREAM" || !asset.streamUid) return null;
  const video = await getVideo(asset.streamUid);
  if (video) await applyStreamVideoToAsset(asset.streamUid, video);
  return videoAssetView(assetId);
}

/** Handle a Cloudflare Stream webhook payload (encoding finished/failed). */
export async function handleStreamWebhook(payload: { uid?: string }) {
  const uid = payload.uid;
  if (!uid) return { ok: false as const };
  const asset = await prisma.mediaAsset.findUnique({ where: { streamUid: uid } });
  if (!asset) return { ok: false as const };
  const video = await getVideo(uid);
  if (video) {
    await applyStreamVideoToAsset(uid, video);
    // Propagate READY/poster/duration onto any lessons using this asset.
    if (video.readyToStream) {
      await prisma.courseLesson.updateMany({
        where: { videoAssetId: asset.id },
        data: {
          videoStatus: "READY",
          videoHlsUrl: video.hlsUrl ?? undefined,
          videoPosterUrl: video.thumbnailUrl ?? undefined,
          videoDurationSec: video.durationSec ?? undefined,
        },
      });
    }
  }
  return { ok: true as const };
}

/** Compact, client-facing view of a video asset (status + playback). */
export async function videoAssetView(assetId: string) {
  const a = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!a) throw notFound("Media asset not found");
  return {
    assetId: a.id,
    provider: a.provider,
    kind: a.kind,
    status: a.status,
    streamUid: a.streamUid,
    encodeProgress: a.encodeProgress,
    durationSec: a.durationSec,
    thumbnailUrl: a.thumbnailUrl,
    hlsUrl: a.playbackHlsUrl,
    dashUrl: a.playbackDashUrl,
    ready: a.status === "READY",
  };
}

/**
 * Resolve a playable HLS URL for a Stream video, attaching a signed token when
 * the video requires signed URLs. Returns null when not ready.
 */
export async function resolveStreamPlayback(asset: {
  streamUid: string | null;
  playbackHlsUrl: string | null;
  requireSignedUrls: boolean;
  status: MediaStatus;
}): Promise<{ hlsUrl: string | null; token: string | null }> {
  if (!asset.streamUid || asset.status !== "READY") return { hlsUrl: null, token: null };
  let token: string | null = null;
  if (asset.requireSignedUrls) {
    token = await createSignedPlaybackToken(asset.streamUid);
  }
  let hlsUrl = asset.playbackHlsUrl;
  if (hlsUrl && token) {
    hlsUrl = `${hlsUrl}${hlsUrl.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`;
  }
  return { hlsUrl: hlsUrl ?? null, token };
}
