"use client";

import { VideoPlayer } from "@/components/media/video-player";

function youtubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function InstructorIntroVideo({
  hlsUrl,
  videoUrl,
  posterUrl,
  title,
}: {
  hlsUrl?: string | null;
  videoUrl?: string | null;
  posterUrl?: string | null;
  title: string;
}) {
  const embed = videoUrl ? youtubeEmbedUrl(videoUrl) : null;
  const playback = hlsUrl ?? (embed ? null : videoUrl);

  if (!embed && !playback) return null;

  if (embed) {
    return (
      <div className="mt-4 overflow-hidden rounded-xl border border-outline-variant/40">
        <iframe
          src={embed}
          title={`${title} intro video`}
          className="aspect-video w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-outline-variant/40">
      <VideoPlayer
        hlsUrl={hlsUrl}
        src={playback ?? undefined}
        poster={posterUrl ?? undefined}
      />
    </div>
  );
}
