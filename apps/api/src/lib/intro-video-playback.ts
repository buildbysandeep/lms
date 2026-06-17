import type { MediaStatus } from "@prisma/client";
import { prisma } from "./prisma.js";
import { publicUrl } from "./media.js";
import { resolveLessonVideoPlayback } from "./lesson-video-playback.js";

export type IntroVideoFields = {
  id: string;
  introVideoUrl: string | null;
  /** MediaAsset id for uploaded intro videos. */
  introVideoKey: string | null;
};

export type ResolvedIntroVideo = {
  hlsUrl: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
  status: MediaStatus | null;
};

/** Resolve a teacher intro video for preview (teacher) or public display (students). */
export async function resolveIntroVideoPlayback(
  profile: IntroVideoFields,
  subjectId: string = "preview",
): Promise<ResolvedIntroVideo> {
  if (profile.introVideoKey) {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: profile.introVideoKey } });
    if (asset) {
      const directPublicUrl =
        asset.provider === "R2" && asset.isPublic ? publicUrl(asset.key) : null;
      return resolveLessonVideoPlayback(
        {
          id: profile.id,
          videoAssetId: asset.id,
          videoStreamUid: asset.streamUid,
          videoHlsUrl: asset.playbackHlsUrl,
          videoStatus: asset.status,
          videoKey: asset.provider === "R2" && !asset.isPublic ? asset.key : null,
          videoUrl: directPublicUrl ?? profile.introVideoUrl,
          videoPosterUrl: asset.thumbnailUrl,
        },
        subjectId,
      );
    }
  }

  const url = profile.introVideoUrl;
  if (!url) {
    return { hlsUrl: null, videoUrl: null, posterUrl: null, status: null };
  }

  const isHls = url.includes(".m3u8") || url.includes("mpegurl");
  return {
    hlsUrl: isHls ? url : null,
    videoUrl: isHls ? null : url,
    posterUrl: null,
    status: "READY",
  };
}
