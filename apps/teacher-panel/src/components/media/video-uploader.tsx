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
  type VideoStatus,
} from "@/lib/upload-actions";

type Phase = "idle" | "uploading" | "processing" | "ready" | "error";

export function VideoUploader({
  lessonId,
  initialStatus,
  initialPosterUrl,
  onReady,
}: {
  lessonId: string;
  initialStatus?: VideoStatus["status"] | null;
  initialPosterUrl?: string | null;
  onReady?: (status: VideoStatus) => void;
}) {
  const [phase, setPhase] = useState<Phase>(
    initialStatus === "READY" ? "ready" : initialStatus ? "processing" : "idle",
  );
  const [uploadPct, setUploadPct] = useState(0);
  const [encodePct, setEncodePct] = useState(0);
  const [poster, setPoster] = useState<string | null>(initialPosterUrl ?? null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploadRef = useRef<tus.Upload | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const beginPolling = useCallback(
    (assetId: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const s = await getVideoStatusAction(assetId);
          setEncodePct(s.encodeProgress);
          if (s.thumbnailUrl) setPoster(s.thumbnailUrl);
          if (s.status === "READY") {
            stopPolling();
            setPhase("ready");
            await attachLessonVideoAction(lessonId, assetId).catch(() => {});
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
    [lessonId, onReady, stopPolling],
  );

  const startUpload = useCallback(
    async (file: File) => {
      setError(null);
      setFileName(file.name);
      setUploadPct(0);
      setEncodePct(0);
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

      if (ticket.protocol !== "tus") {
        // R2 fallback (Stream not configured): plain resumable-less PUT.
        try {
          await fetch(ticket.uploadUrl, {
            method: "PUT",
            headers: ticket.headers ?? { "Content-Type": file.type },
            body: file,
          });
          await confirmVideoUploadAction(ticket.assetId);
          await attachLessonVideoAction(lessonId, ticket.assetId).catch(() => {});
          setUploadPct(100);
          setPhase("ready");
          toast.success("Video uploaded");
        } catch (e) {
          setPhase("error");
          setError(e instanceof Error ? e.message : "Upload failed");
        }
        return;
      }

      // Resumable tus upload directly to Cloudflare Stream.
      const upload = new tus.Upload(file, {
        endpoint: ticket.uploadUrl,
        uploadUrl: ticket.uploadUrl, // direct creator upload: PATCH to this URL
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
            if (s.status === "READY") {
              setPhase("ready");
              await attachLessonVideoAction(lessonId, ticket!.assetId).catch(() => {});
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
    [beginPolling, lessonId, onReady],
  );

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void startUpload(file);
  }

  function reset() {
    uploadRef.current?.abort();
    stopPolling();
    setPhase("idle");
    setUploadPct(0);
    setEncodePct(0);
    setError(null);
    setFileName(null);
  }

  return (
    <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-on-surface">
        <Film className="h-4 w-4 text-primary" /> Lesson video
      </div>

      {phase === "idle" && (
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
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt="Video poster" className="h-14 w-24 rounded-lg object-cover" />
          ) : (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          )}
          <div className="flex-1">
            <p className="text-sm font-bold text-emerald-700">Video ready to stream</p>
            <p className="text-xs text-on-surface-variant">Adaptive HLS · plays on all devices</p>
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
