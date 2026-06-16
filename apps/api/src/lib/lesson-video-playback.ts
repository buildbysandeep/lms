import type { MediaStatus } from "@prisma/client";
import { prisma } from "./prisma.js";
import { env } from "../env.js";
import { publicUrl, resolveStreamPlayback, syncVideoStatus } from "./media.js";
import { signMediaUrl, signPlaybackToken } from "./signed-media.js";

export type LessonVideoFields = {
  id: string;
  videoAssetId?: string | null;
  videoStreamUid?: string | null;
  videoHlsUrl?: string | null;
  videoStatus?: MediaStatus | string | null;
  videoKey?: string | null;
  videoUrl?: string | null;
  videoPosterUrl?: string | null;
};

export type ResolvedLessonVideo = {
  hlsUrl: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
  status: MediaStatus | null;
};

function playbackProxyUrl(key: string, lessonId: string, subjectId: string) {
  const token = signPlaybackToken({ key, lessonId, subjectId });
  const base = env.API_PUBLIC_URL.replace(/\/$/, "");
  return `${base}/api/media/playback/${token}`;
}

/**
 * Resolve playable video URLs for a lesson (HLS or MP4 proxy/CDN).
 * Syncs linked Stream assets so status/URLs are fresh before returning.
 */
export async function resolveLessonVideoPlayback(
  lesson: LessonVideoFields,
  subjectId: string,
): Promise<ResolvedLessonVideo> {
  let posterUrl = lesson.videoPosterUrl ?? null;
  let status = (lesson.videoStatus as MediaStatus | null) ?? null;

  if (lesson.videoAssetId) {
    await syncVideoStatus(lesson.videoAssetId).catch(() => {});
    const asset = await prisma.mediaAsset.findUnique({ where: { id: lesson.videoAssetId } });
    if (asset) {
      posterUrl = asset.thumbnailUrl ?? posterUrl;
      status = asset.status;

      if (asset.provider === "STREAM" && asset.streamUid) {
        const playback = await resolveStreamPlayback({
          streamUid: asset.streamUid,
          playbackHlsUrl: asset.playbackHlsUrl ?? lesson.videoHlsUrl ?? null,
          requireSignedUrls: asset.requireSignedUrls,
          status: asset.status,
        });
        if (playback.hlsUrl) {
          return { hlsUrl: playback.hlsUrl, videoUrl: null, posterUrl, status };
        }
      }

      if (asset.provider === "R2") {
        if (asset.isPublic) {
          return {
            hlsUrl: null,
            videoUrl: publicUrl(asset.key),
            posterUrl,
            status,
          };
        }
        return {
          hlsUrl: null,
          videoUrl: playbackProxyUrl(asset.key, lesson.id, subjectId),
          posterUrl,
          status,
        };
      }
    }
  }

  if (lesson.videoStreamUid) {
    const asset = await prisma.mediaAsset.findFirst({ where: { streamUid: lesson.videoStreamUid } });
    const playback = await resolveStreamPlayback({
      streamUid: lesson.videoStreamUid,
      playbackHlsUrl: lesson.videoHlsUrl ?? null,
      requireSignedUrls: asset?.requireSignedUrls ?? false,
      status: (lesson.videoStatus as MediaStatus) ?? asset?.status ?? "TRANSCODING",
    });
    if (playback.hlsUrl) {
      return { hlsUrl: playback.hlsUrl, videoUrl: null, posterUrl, status };
    }
  }

  if (lesson.videoKey) {
    return {
      hlsUrl: null,
      videoUrl: playbackProxyUrl(lesson.videoKey, lesson.id, subjectId),
      posterUrl,
      status,
    };
  }

  if (lesson.videoUrl) {
    return {
      hlsUrl: null,
      videoUrl: signMediaUrl(lesson.videoUrl, lesson.id, subjectId) ?? lesson.videoUrl,
      posterUrl,
      status,
    };
  }

  return { hlsUrl: null, videoUrl: null, posterUrl, status };
}
