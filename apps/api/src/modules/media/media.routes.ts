/**
 * Authenticated media routes — shared by teachers, students and admins.
 * Mounted at /api/media.
 *
 *   POST /api/media/uploads        → request a presigned upload URL
 *   POST /api/media/uploads/:id/confirm → confirm + scan + mark ready
 *   GET  /api/media/uploads/:id    → asset status
 *   DELETE /api/media/uploads/:id  → delete asset (owner only)
 *   GET  /api/media/download/:id   → fresh signed download URL (owner/admin)
 *   GET  /api/media/preview/:id    → inline signed preview URL (owner/admin)
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  requestUpload,
  confirmUpload,
  deleteAsset,
  getAsset,
  getSignedDownloadUrl,
  getSignedPreviewUrl,
  requestVideoUpload,
  confirmVideoUpload,
  syncVideoStatus,
  videoAssetView,
  videoTranscodingActive,
} from "../../lib/media.js";
import { storageEnabled } from "../../lib/storage.js";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";

const uploadKind = z.enum(["VIDEO", "IMAGE", "CAPTION", "RESOURCE", "AUDIO", "SUBMISSION"]);

const requestSchema = z.object({
  kind: uploadKind,
  contentType: z.string().min(1).max(150),
  sizeBytes: z.number().int().positive(),
  originalName: z.string().max(255).optional(),
  isPublic: z.boolean().optional(),
});

const videoRequestSchema = z.object({
  sizeBytes: z.number().int().positive(),
  originalName: z.string().max(255).optional(),
});

// Kinds that may be served via the public CDN. Lesson videos & resources stay private.
const PUBLIC_ALLOWED = new Set(["IMAGE"]);

export async function mediaRoutes(app: FastifyInstance) {
  app.get("/config", { onRequest: [app.authenticate] }, async () => ({
    enabled: storageEnabled,
    videoTranscoding: await videoTranscodingActive(),
  }));

  // --- Video (Cloudflare Stream) — resumable upload + transcode status ---

  app.post("/videos", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    if (user.kind === "STUDENT") throw forbidden("Only instructors and admins may upload videos");
    const body = videoRequestSchema.parse(request.body);
    return requestVideoUpload({
      sizeBytes: body.sizeBytes,
      originalName: body.originalName,
      ownerUserId: user.id,
      ownerKind: user.kind,
    });
  });

  app.post("/videos/:id/confirm", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const { id } = request.params as { id: string };
    return confirmVideoUpload(id, user.kind === "ADMIN" ? undefined : user.id);
  });

  // Polled by the builder while encoding runs to drive the progress indicator.
  app.get("/videos/:id/status", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const { id } = request.params as { id: string };
    const asset = await getAsset(id);
    if (!asset) throw notFound("Media asset not found");
    if (asset.ownerUserId && asset.ownerUserId !== user.id && user.kind !== "ADMIN") {
      throw forbidden("Not your media asset");
    }
    return (await syncVideoStatus(id)) ?? videoAssetView(id);
  });

  app.post("/uploads", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const body = requestSchema.parse(request.body);

    if (user.kind === "STUDENT" && body.kind !== "IMAGE" && body.kind !== "SUBMISSION") {
      throw forbidden("Students may only upload images and assignment submissions");
    }
    if (user.kind === "TEACHER" && body.kind === "SUBMISSION") {
      throw forbidden("Only students may upload assignment submissions");
    }

    // Only images may be marked public; everything else is private by default.
    const isPublic = Boolean(body.isPublic) && PUBLIC_ALLOWED.has(body.kind);

    return requestUpload({
      kind: body.kind,
      contentType: body.contentType,
      sizeBytes: body.sizeBytes,
      originalName: body.originalName,
      ownerUserId: user.id,
      ownerKind: user.kind,
      isPublic,
    });
  });

  app.post("/uploads/:id/confirm", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const { id } = request.params as { id: string };
    return confirmUpload(id, user.id);
  });

  app.get("/uploads/:id", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const { id } = request.params as { id: string };
    const asset = await getAsset(id);
    if (!asset) throw notFound("Media asset not found");
    if (asset.ownerUserId && asset.ownerUserId !== user.id && user.kind !== "ADMIN") {
      throw forbidden("Not your media asset");
    }
    return {
      assetId: asset.id,
      key: asset.key,
      status: asset.status,
      kind: asset.kind,
      contentType: asset.contentType,
      sizeBytes: asset.sizeBytes,
      isPublic: asset.isPublic,
    };
  });

  app.delete("/uploads/:id", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const { id } = request.params as { id: string };
    await deleteAsset(id, user.kind === "ADMIN" ? undefined : user.id);
    return { ok: true };
  });

  app.get("/download/:id", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const { id } = request.params as { id: string };
    const asset = await getAsset(id);
    if (!asset) throw notFound("Media asset not found");
    if (asset.ownerUserId && asset.ownerUserId !== user.id && user.kind !== "ADMIN") {
      throw forbidden("Not your media asset");
    }
    if (asset.status !== "READY") throw badRequest("Asset is not ready");
    const url = await getSignedDownloadUrl(asset.key, asset.originalName ?? undefined);
    return { url };
  });

  /** Inline preview URL (opens in browser tab; no forced download). */
  app.get("/preview/:id", { onRequest: [app.authenticate] }, async (request) => {
    const user = request.currentUser!;
    const { id } = request.params as { id: string };
    const asset = await getAsset(id);
    if (!asset) throw notFound("Media asset not found");
    if (asset.ownerUserId && asset.ownerUserId !== user.id && user.kind !== "ADMIN") {
      throw forbidden("Not your media asset");
    }
    if (asset.status !== "READY") throw badRequest("Asset is not ready");
    const url = await getSignedPreviewUrl(asset.key);
    return { url };
  });
}
