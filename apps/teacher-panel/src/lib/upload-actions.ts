"use server";

import { apiPost, apiDelete, apiGet } from "@/lib/api";

export type UploadKind = "VIDEO" | "IMAGE" | "CAPTION" | "RESOURCE" | "AUDIO";

export type PresignResult = {
  assetId: string;
  key: string;
  uploadUrl: string;
  expiresIn: number;
  method: "PUT";
  headers: Record<string, string>;
};

export type ConfirmResult = {
  assetId: string;
  key: string;
  status: string;
  kind: string;
  contentType: string;
  sizeBytes: number;
  url: string | null;
};

/**
 * Step 1 — ask the API for a presigned R2 upload URL. The httpOnly auth cookie
 * is read server-side so the client never sees the token.
 */
export async function requestUploadAction(input: {
  kind: UploadKind;
  contentType: string;
  sizeBytes: number;
  originalName?: string;
  isPublic?: boolean;
}): Promise<PresignResult> {
  return apiPost<PresignResult>("/api/media/uploads", input);
}

/** Step 3 — confirm the upload so the API can verify + scan + mark it READY. */
export async function confirmUploadAction(assetId: string): Promise<ConfirmResult> {
  return apiPost<ConfirmResult>(`/api/media/uploads/${assetId}/confirm`, {});
}

export async function deleteUploadAction(assetId: string): Promise<void> {
  await apiDelete(`/api/media/uploads/${assetId}`);
}

/** Fresh signed download URL for a private uploaded asset (attachment). */
export async function getAssetDownloadUrlAction(assetId: string): Promise<{ url: string }> {
  return apiGet<{ url: string }>(`/api/media/download/${assetId}`);
}

/** Inline preview URL for a private uploaded asset (opens in browser tab). */
export async function getAssetPreviewUrlAction(assetId: string): Promise<{ url: string }> {
  return apiGet<{ url: string }>(`/api/media/preview/${assetId}`);
}

export type LessonResourceUrls = {
  name: string | null;
  previewUrl: string | null;
  downloadUrl: string | null;
};

export async function getLessonResourcePreviewAction(lessonId: string): Promise<LessonResourceUrls> {
  return apiGet<LessonResourceUrls>(`/api/teacher/lessons/${lessonId}/resource/preview`);
}

// ---------------------------------------------------------------------------
// Video (Cloudflare Stream) — resumable upload + transcode status
// ---------------------------------------------------------------------------

export type VideoUploadTicket = {
  assetId: string;
  provider: "STREAM" | "R2";
  protocol: "tus" | "put";
  uploadUrl: string;
  streamUid?: string;
  method?: string;
  headers?: Record<string, string>;
};

export type VideoStatus = {
  assetId: string;
  provider: "STREAM" | "R2";
  status: "PENDING" | "UPLOADED" | "SCANNING" | "TRANSCODING" | "READY" | "INFECTED" | "FAILED";
  encodeProgress: number;
  durationSec: number | null;
  thumbnailUrl: string | null;
  hlsUrl: string | null;
  ready: boolean;
};

/** Step 1 — reserve a Stream video + resumable (tus) upload URL. */
export async function requestVideoUploadAction(input: {
  sizeBytes: number;
  originalName?: string;
}): Promise<VideoUploadTicket> {
  return apiPost<VideoUploadTicket>("/api/media/videos", input);
}

/** Step 3 — confirm upload completed; returns current transcode status. */
export async function confirmVideoUploadAction(assetId: string): Promise<VideoStatus> {
  return apiPost<VideoStatus>(`/api/media/videos/${assetId}/confirm`, {});
}

/** Poll encoding status while the video transcodes. */
export async function getVideoStatusAction(assetId: string): Promise<VideoStatus> {
  return apiGet<VideoStatus>(`/api/media/videos/${assetId}/status`);
}

/** Attach a finished video asset to a lesson. */
export type LessonVideoPreview = {
  playbackUrl: string | null;
  posterUrl: string | null;
  status: string | null;
};

export async function getLessonVideoPreviewAction(lessonId: string): Promise<LessonVideoPreview> {
  return apiGet<LessonVideoPreview>(`/api/teacher/lessons/${lessonId}/video/preview`);
}

export type AttachedLessonVideo = {
  videoUrl: string | null;
  videoHlsUrl: string | null;
  videoPosterUrl: string | null;
  videoStatus: string | null;
};

export async function attachLessonVideoAction(
  lessonId: string,
  assetId: string,
): Promise<AttachedLessonVideo> {
  return apiPost<AttachedLessonVideo>(`/api/teacher/lessons/${lessonId}/video`, { assetId });
}

// ---------------------------------------------------------------------------
// Teacher profile intro video
// ---------------------------------------------------------------------------

export type IntroVideoPreview = {
  playbackUrl: string | null;
  posterUrl: string | null;
  status: string | null;
  assetId: string | null;
};

export async function getIntroVideoPreviewAction(): Promise<IntroVideoPreview> {
  return apiGet<IntroVideoPreview>("/api/teacher/profile/intro-video/preview");
}

export async function attachIntroVideoAction(assetId: string): Promise<IntroVideoPreview> {
  return apiPost<IntroVideoPreview>("/api/teacher/profile/intro-video", { assetId });
}
