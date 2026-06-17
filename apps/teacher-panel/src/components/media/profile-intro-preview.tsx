"use client";

import { useEffect, useState } from "react";
import { getIntroVideoPreviewAction } from "@/lib/upload-actions";
import { VideoPreview } from "@/components/media/video-uploader";

export function ProfileIntroPreview({
  hasVideo,
}: {
  hasVideo: boolean;
}) {
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!hasVideo) return;
    let cancelled = false;
    void (async () => {
      try {
        const preview = await getIntroVideoPreviewAction();
        if (!cancelled) {
          setPlaybackUrl(preview.playbackUrl);
          setPosterUrl(preview.posterUrl);
        }
      } catch {
        /* optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasVideo]);

  if (!hasVideo || (!playbackUrl && !posterUrl)) return null;

  return (
    <div className="surface-card p-6">
      <h3 className="font-headline text-sm font-bold uppercase tracking-widest text-on-surface-variant">
        Intro video
      </h3>
      <div className="mt-3">
        <VideoPreview src={playbackUrl} poster={posterUrl} />
      </div>
    </div>
  );
}
