"use client";

/**
 * VideoUploader — resumable (tus) upload to Cloudflare Stream with a live
 * progress bar and a post-upload transcode/processing indicator.
 *
 * Flow:
 *   1. requestVideoUploadAction()  → reserves a Stream video + tus upload URL
 *   2. tus.Upload streams the file directly to Cloudflare (resumable; survives
 *      flaky networks and can be paused/retried)
 *   3. confirmVideoUploadAction()  → flips the asset to TRANSCODING
 *   4. poll getVideoStatusAction() → drive the encoding progress until READY
 *   5. attachLessonVideoAction()   → link the finished video to the lesson
 */
import { useCallback, useEffect, useRef, useState } from "react";
import * as tus from "tus-js-client";
import { CheckCircle2, Film, Loader2, RotateCcw, UploadCloud, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  requestVideoUploadAction,
  confirmVideoUploadAction,
  getVideoStatusAction,
  attachLessonVideoAction,
  getLessonVideoPreviewAction,
  type AttachedLessonVideo,
  type VideoStatus,
} from "@/lib/upload-actions";

type Phase = "idle" | "uploading" | "processing" | "ready" | "error";

function initialPhase(
  status?: VideoStatus["status"] | null,
  playbackUrl?: string | null,
  posterUrl?: string | null,
): Phase {
  if (status === "READY") return "ready";
  if (status && status !== "FAILED" && status !== "INFECTED") return "processing";
  if (playbackUrl || posterUrl) return "ready";
  return "idle";
}

export function VideoUploader({
  lessonId,
  initialStatus,
  initialPosterUrl,
  initialPlaybackUrl,
  initialAssetId,
  onReady,
}: {
  lessonId: string;
  initialStatus?: VideoStatus["status"] | null;
  initialPosterUrl?: string | null;
  /** HLS or direct MP4 URL persisted on the lesson. */
  initialPlaybackUrl?: string | null;
  initialAssetId?: string | null;
  onReady?: (status: VideoStatus) => void;
}) {
  const [phase, setPhase] = useState<Phase>(() =>
    initialPhase(initialStatus, initialPlaybackUrl, initialPosterUrl),
  );
  const [uploadPct, setUploadPct] = useState(0);
  const [encodePct, setEncodePct] = useState(0);
  const [poster, setPoster] = useState<string | null>(initialPosterUrl ?? null);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(initialPlaybackUrl ?? null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploadRef = useRef<tus.Upload | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const localPreviewRef = useRef<string | null>(null);
  const assetIdRef = useRef<string | null>(initialAssetId ?? null);
  const resumedPollingRef = useRef(false);

  const revokeLocalPreview = useCallback(() => {
    if (localPreviewRef.current) {
      URL.revokeObjectURL(localPreviewRef.current);
      localPreviewRef.current = null;
    }
    setLocalPreview(null);
  }, []);

  const applyLessonVideo = useCallback((lesson: AttachedLessonVideo) => {
    if (lesson.videoPosterUrl) setPoster(lesson.videoPosterUrl);
    const url = lesson.videoHlsUrl ?? lesson.videoUrl;
    if (url) setPlaybackUrl(url);
    if (lesson.videoStatus === "READY") setPhase("ready");
  }, []);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  // Load persisted playback URLs when the editor reopens (signed HLS / proxy MP4).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const preview = await getLessonVideoPreviewAction(lessonId);
        if (cancelled || localPreviewRef.current) return;
        if (preview.posterUrl) setPoster(preview.posterUrl);
        if (preview.playbackUrl) setPlaybackUrl(preview.playbackUrl);
        if (preview.playbackUrl || preview.posterUrl) {
          if (preview.status === "READY" || preview.playbackUrl) setPhase("ready");
          else if (preview.status) setPhase("processing");
        }
      } catch {
        /* no stored video */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  const beginPolling = useCallback(
    (assetId: string) => {
      assetIdRef.current = assetId;
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const s = await getVideoStatusAction(assetId);
          setEncodePct(s.encodeProgress);
          if (s.thumbnailUrl) setPoster(s.thumbnailUrl);
          if (s.hlsUrl) setPlaybackUrl(s.hlsUrl);
          if (s.status === "READY") {
            stopPolling();
            setPhase("ready");
            const lesson = await attachLessonVideoAction(lessonId, assetId).catch(() => null);
            if (lesson) applyLessonVideo(lesson);
            toast.success("Video ready");
            onReady?.(s);
          } else if (s.status === "FAILED" || s.status === "INFECTED") {
            stopPolling();
            setPhase("error");
            setError(s.status === "INFECTED" ? "File failed a malware scan" : "Transcoding failed");
          }
        } catch {
          /* keep polling; transient errors are fine */
        }
      }, 3000);
    },
    [applyLessonVideo, lessonId, onReady, stopPolling],
  );

  // Resume polling when reopening the editor while a video is still encoding.
  useEffect(() => {
    if (resumedPollingRef.current) return;
    if (!initialAssetId || initialStatus === "READY") return;
    if (phase !== "processing") return;
    resumedPollingRef.current = true;
    beginPolling(initialAssetId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startUpload = useCallback(
    async (file: File) => {
      setError(null);
      setFileName(file.name);
      setUploadPct(0);
      setEncodePct(0);
      setPlaybackUrl(null);
      revokeLocalPreview();
      const objectUrl = URL.createObjectURL(file);
      localPreviewRef.current = objectUrl;
      setLocalPreview(objectUrl);
      setPhase("uploading");

      let ticket;
      try {
        ticket = await requestVideoUploadAction({
          sizeBytes: file.size,
          originalName: file.name,
        });
      } catch (e) {
        setPhase("error");
        setError(e instanceof Error ? e.message : "Could not start upload");
        return;
      }

      assetIdRef.current = ticket.assetId;

      if (ticket.protocol !== "tus") {
        // R2 fallback (Stream not configured): plain resumable-less PUT.
        try {
          await fetch(ticket.uploadUrl, {
            method: "PUT",
            headers: ticket.headers ?? { "Content-Type": file.type },
            body: file,
          });
          await confirmVideoUploadAction(ticket.assetId);
          const lesson = await attachLessonVideoAction(lessonId, ticket.assetId);
          applyLessonVideo(lesson);
          setUploadPct(100);
          setPhase("ready");
          toast.success("Video uploaded");
          onReady?.({
            assetId: ticket.assetId,
            provider: "R2",
            status: "READY",
            encodeProgress: 100,
            durationSec: null,
            thumbnailUrl: lesson.videoPosterUrl,
            hlsUrl: lesson.videoHlsUrl,
            ready: true,
          });
        } catch (e) {
          setPhase("error");
          setError(e instanceof Error ? e.message : "Upload failed");
        }
        return;
      }

      // Resumable tus upload directly to Cloudflare Stream.
      const upload = new tus.Upload(file, {
        endpoint: ticket.uploadUrl,
        uploadUrl: ticket.uploadUrl,
        retryDelays: [0, 1000, 3000, 5000, 10000],
        chunkSize: 50 * 1024 * 1024,
        metadata: { filename: file.name, filetype: file.type },
        onError: (err) => {
          setPhase("error");
          setError(err.message || "Upload failed");
        },
        onProgress: (sent, total) => {
          setUploadPct(Math.round((sent / total) * 100));
        },
        onSuccess: async () => {
          setUploadPct(100);
          setPhase("processing");
          try {
            const s = await confirmVideoUploadAction(ticket!.assetId);
            setEncodePct(s.encodeProgress);
            if (s.thumbnailUrl) setPoster(s.thumbnailUrl);
            if (s.hlsUrl) setPlaybackUrl(s.hlsUrl);
            if (s.status === "READY") {
              setPhase("ready");
              const lesson = await attachLessonVideoAction(lessonId, ticket!.assetId);
              applyLessonVideo(lesson);
              onReady?.(s);
            } else {
              beginPolling(ticket!.assetId);
            }
          } catch {
            beginPolling(ticket!.assetId);
          }
        },
      });
      uploadRef.current = upload;
      upload.start();
    },
    [applyLessonVideo, beginPolling, lessonId, onReady, revokeLocalPreview],
  );

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void startUpload(file);
  }

  function reset() {
    uploadRef.current?.abort();
    stopPolling();
    revokeLocalPreview();
    assetIdRef.current = null;
    setPhase("idle");
    setUploadPct(0);
    setEncodePct(0);
    setPlaybackUrl(null);
    setPoster(null);
    setError(null);
    setFileName(null);
  }

  const previewSrc = localPreview ?? playbackUrl;
  const showPreview = Boolean(previewSrc || poster);
  const hasStoredVideo = phase !== "idle" || showPreview;

  return (
    <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-on-surface">
        <Film className="h-4 w-4 text-primary" /> Lesson video
      </div>

      {showPreview && <VideoPreview src={previewSrc} poster={poster} className="mb-3" />}

      {phase === "idle" && !hasStoredVideo && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-outline-variant/60 py-10 text-sm font-semibold text-on-surface-variant transition hover:border-primary/60 hover:bg-primary/5"
        >
          <UploadCloud className="h-7 w-7 text-primary" />
          Click to select a video (MP4, MOV, WebM)
          <span className="text-xs font-normal">
            Large files upload directly &amp; resume automatically if interrupted
          </span>
        </button>
      )}

      {phase === "uploading" && (
        <ProgressBlock
          icon={<Loader2 className="h-4 w-4 animate-spin text-primary" />}
          label={`Uploading ${fileName ?? "video"}…`}
          pct={uploadPct}
          hint={`${uploadPct}% uploaded`}
        />
      )}

      {phase === "processing" && (
        <ProgressBlock
          icon={<Loader2 className="h-4 w-4 animate-spin text-amber-600" />}
          label="Processing &amp; transcoding to adaptive quality…"
          pct={encodePct}
          hint={encodePct > 0 ? `${encodePct}% encoded` : "Queued for encoding"}
          tone="amber"
        />
      )}

      {phase === "ready" && (
        <div className="flex items-center gap-3 rounded-xl bg-emerald-500/10 p-3">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
          <div className="flex-1">
            <p className="text-sm font-bold text-emerald-700">Video ready to stream</p>
            <p className="text-xs text-on-surface-variant">
              {fileName ? fileName : "Adaptive HLS · plays on all devices"}
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Replace
          </button>
        </div>
      )}

      {phase === "idle" && hasStoredVideo && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant/60 px-3 py-2 text-sm font-semibold text-on-surface-variant hover:border-primary/60 hover:bg-primary/5"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Replace video
        </button>
      )}

      {phase === "error" && (
        <div className="flex items-center gap-3 rounded-xl bg-error-container/40 p-3">
          <XCircle className="h-6 w-6 text-error" />
          <div className="flex-1">
            <p className="text-sm font-bold text-error">Upload failed</p>
            <p className="text-xs text-on-surface-variant">{error}</p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-error/10 px-3 py-1.5 text-xs font-bold text-error hover:bg-error/20"
          >
            Try again
          </button>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}

export function VideoPreview({
  src,
  poster,
  className = "",
}: {
  src: string | null;
  poster?: string | null;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [usePosterOnly, setUsePosterOnly] = useState(!src && Boolean(poster));

  useEffect(() => {
    setUsePosterOnly(!src && Boolean(poster));
  }, [src, poster]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src || usePosterOnly) return;

    const isHls = src.includes(".m3u8") || src.includes("mpegurl");
    if (!isHls) {
      video.src = src;
      return;
    }

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      return;
    }

    let hls: import("hls.js").default | null = null;
    let cancelled = false;

    void import("hls.js").then((mod) => {
      if (cancelled) return;
      const Hls = mod.default;
      if (!Hls.isSupported()) {
        video.src = src;
        return;
      }
      hls = new Hls();
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, () => {
        if (poster) setUsePosterOnly(true);
      });
    });

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [src, poster, usePosterOnly]);

  if (!src && !poster) return null;

  if (usePosterOnly && poster) {
    return (
      <div
        className={`overflow-hidden rounded-xl border border-outline-variant/40 bg-black ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={poster} alt="Video poster" className="aspect-video w-full object-contain" />
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border border-outline-variant/40 bg-black ${className}`}
    >
      <video
        ref={videoRef}
        poster={poster ?? undefined}
        controls
        playsInline
        preload="metadata"
        className="aspect-video w-full object-contain"
        onError={() => {
          if (poster) setUsePosterOnly(true);
        }}
      />
    </div>
  );
}

function ProgressBlock({
  icon,
  label,
  pct,
  hint,
  tone = "primary",
}: {
  icon: React.ReactNode;
  label: string;
  pct: number;
  hint: string;
  tone?: "primary" | "amber";
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-on-surface">
        {icon}
        <span dangerouslySetInnerHTML={{ __html: label }} />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
        <div
          className={`h-full rounded-full transition-all ${
            tone === "amber" ? "bg-amber-500" : "bg-primary"
          }`}
          style={{ width: `${Math.max(2, pct)}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-on-surface-variant">{hint}</p>
    </div>
  );
}
