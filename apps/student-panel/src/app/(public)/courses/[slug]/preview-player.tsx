"use client";

/**
 * PreviewPlayer — lets visitors watch a free-preview lesson directly on the
 * public course page. Renders a "Preview" pill/button that opens a modal with
 * the full VideoPlayer. Lessons without a playable preview video fall back to a
 * plain "Preview" chip.
 */
import { useState } from "react";
import { PlayCircle, X } from "lucide-react";
import { VideoPlayer } from "@/components/media/video-player";

export function PreviewButton({
  title,
  hlsUrl,
  videoUrl,
  posterUrl,
}: {
  title: string;
  hlsUrl: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
}) {
  const [open, setOpen] = useState(false);
  const playable = Boolean(hlsUrl || videoUrl);

  if (!playable) {
    return <span className="chip bg-emerald-100 text-emerald-800">Preview</span>;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 transition hover:bg-emerald-200"
      >
        <PlayCircle className="h-3.5 w-3.5" /> Preview
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-outline-variant/40 px-5 py-3">
              <p className="truncate font-headline text-sm font-bold">{title}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close preview"
                className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-high"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <VideoPlayer
              hlsUrl={hlsUrl}
              src={videoUrl}
              poster={posterUrl}
              className="aspect-video w-full"
            />
          </div>
        </div>
      )}
    </>
  );
}
