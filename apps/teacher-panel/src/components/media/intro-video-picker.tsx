"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as tus from "tus-js-client";
import { CheckCircle2, Film, Link2, Loader2, RotateCcw, UploadCloud, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  requestVideoUploadAction,
  confirmVideoUploadAction,
  getVideoStatusAction,
  attachIntroVideoAction,
  getIntroVideoPreviewAction,
  type VideoStatus,
} from "@/lib/upload-actions";
import { VideoPreview } from "@/components/media/video-uploader";

type Phase = "idle" | "uploading" | "processing" | "ready" | "error";
type Mode = "upload" | "url";

export type IntroVideoValue = {
  url: string | null;
  assetId: string | null;
  posterUrl: string | null;
};

function initialPhase(
  status?: VideoStatus["status"] | string | null,
  playbackUrl?: string | null,
  posterUrl?: string | null,
): Phase {
  if (status === "READY" || playbackUrl || posterUrl) return "ready";
  if (status && status !== "FAILED" && status !== "INFECTED") return "processing";
  return "idle";
}

export function IntroVideoPicker({
  value,
  onChange,
  onUploadingChange,
}: {
  value: IntroVideoValue;
  onChange: (next: IntroVideoValue) => void;
  onUploadingChange?: (busy: boolean) => void;
}) {
  const [mode, setMode] = useState<Mode>("upload");
  const [phase, setPhase] = useState<Phase>(() =>
    initialPhase(null, value.url, value.posterUrl),
  );
  const [uploadPct, setUploadPct] = useState(0);
  const [encodePct, setEncodePct] = useState(0);
  const [poster, setPoster] = useState<string | null>(value.posterUrl);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(value.url);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const uploadRef = useRef<tus.Upload | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const localPreviewRef = useRef<string | null>(null);
  const assetIdRef = useRef<string | null>(value.assetId);
  const loadedPreviewRef = useRef(false);

  const busy = phase === "uploading" || phase === "processing";

  useEffect(() => {
    onUploadingChange?.(busy);
  }, [busy, onUploadingChange]);

  const revokeLocalPreview = useCallback(() => {
    if (localPreviewRef.current) {
      URL.revokeObjectURL(localPreviewRef.current);
      localPreviewRef.current = null;
    }
    setLocalPreview(null);
  }, []);

  const applyPreview = useCallback(
    (preview: { playbackUrl: string | null; posterUrl: string | null; assetId: string | null }) => {
      if (preview.posterUrl) setPoster(preview.posterUrl);
      if (preview.playbackUrl) setPlaybackUrl(preview.playbackUrl);
      assetIdRef.current = preview.assetId;
      if (preview.playbackUrl || preview.posterUrl) setPhase("ready");
      onChange({
        url: preview.playbackUrl,
        assetId: preview.assetId,
        posterUrl: preview.posterUrl,
      });
    },
    [onChange],
  );

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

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
            const attached = await attachIntroVideoAction(assetId);
            applyPreview(attached);
            toast.success("Intro video ready");
          } else if (s.status === "FAILED" || s.status === "INFECTED") {
            stopPolling();
            setPhase("error");
            setError(s.status === "INFECTED" ? "File failed a malware scan" : "Transcoding failed");
          }
        } catch {
          /* keep polling */
        }
      }, 3000);
    },
    [applyPreview, stopPolling],
  );

  // Reload signed playback URLs when reopening the profile editor.
  useEffect(() => {
    if (loadedPreviewRef.current) return;
    if (!value.assetId && !value.url) return;
    loadedPreviewRef.current = true;
    let cancelled = false;
    void (async () => {
      try {
        const preview = await getIntroVideoPreviewAction();
        if (cancelled || localPreviewRef.current) return;
        applyPreview(preview);
        if (
          preview.assetId &&
          preview.status &&
          preview.status !== "READY" &&
          preview.status !== "FAILED" &&
          preview.status !== "INFECTED"
        ) {
          setPhase("processing");
          beginPolling(preview.assetId);
        }
      } catch {
        if (!cancelled && value.url) {
          setPlaybackUrl(value.url);
          setPoster(value.posterUrl);
          setPhase("ready");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyPreview, beginPolling, value.assetId, value.posterUrl, value.url]);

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
        try {
          await fetch(ticket.uploadUrl, {
            method: "PUT",
            headers: ticket.headers ?? { "Content-Type": file.type },
            body: file,
          });
          await confirmVideoUploadAction(ticket.assetId);
          const attached = await attachIntroVideoAction(ticket.assetId);
          applyPreview(attached);
          setUploadPct(100);
          setPhase("ready");
          toast.success("Intro video uploaded");
        } catch (e) {
          setPhase("error");
          setError(e instanceof Error ? e.message : "Upload failed");
        }
        return;
      }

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
              const attached = await attachIntroVideoAction(ticket!.assetId);
              applyPreview(attached);
              setPhase("ready");
              toast.success("Intro video ready");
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
    [applyPreview, beginPolling, revokeLocalPreview],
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
    onChange({ url: null, assetId: null, posterUrl: null });
  }

  function useExternalUrl() {
    const url = urlDraft.trim();
    if (!url) {
      toast.error("Paste a video URL first.");
      return;
    }
    try {
      new URL(url);
    } catch {
      toast.error("Enter a valid URL.");
      return;
    }
    setPoster(null);
    setPlaybackUrl(url);
    setPhase("ready");
    onChange({ url, assetId: null, posterUrl: null });
    setUrlDraft("");
    toast.success("Intro video URL set — save your profile to keep it");
  }

  const previewSrc = localPreview ?? playbackUrl;
  const showPreview = Boolean(previewSrc || poster);
  const hasStoredVideo = phase !== "idle" || showPreview;

  return (
    <div className="space-y-3">
      {showPreview && <VideoPreview src={previewSrc} poster={poster} className="max-w-md" />}

      <div className="inline-flex rounded-lg bg-surface-container-high p-0.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => setMode("upload")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
            mode === "upload" ? "bg-surface-container-lowest text-primary shadow-sm" : "text-on-surface-variant"
          }`}
        >
          <UploadCloud className="h-3.5 w-3.5" /> Upload
        </button>
        <button
          type="button"
          onClick={() => setMode("url")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
            mode === "url" ? "bg-surface-container-lowest text-primary shadow-sm" : "text-on-surface-variant"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" /> Paste URL
        </button>
      </div>

      {mode === "upload" ? (
        <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-on-surface">
            <Film className="h-4 w-4 text-primary" /> Intro video
          </div>

          {phase === "idle" && !hasStoredVideo && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex w-full max-w-md flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-outline-variant/60 py-8 text-sm font-semibold text-on-surface-variant transition hover:border-primary/60 hover:bg-primary/5"
            >
              <UploadCloud className="h-6 w-6 text-primary" />
              Upload a short intro (MP4, MOV, WebM)
            </button>
          )}

          {phase === "uploading" && (
            <ProgressBlock
              icon={<Loader2 className="h-4 w-4 animate-spin text-primary" />}
              label="Uploading…"
              pct={uploadPct}
              hint={`${uploadPct}% uploaded`}
            />
          )}

          {phase === "processing" && (
            <ProgressBlock
              icon={<Loader2 className="h-4 w-4 animate-spin text-amber-600" />}
              label="Processing video…"
              pct={encodePct}
              hint={encodePct > 0 ? `${encodePct}% encoded` : "Queued for encoding"}
              tone="amber"
            />
          )}

          {phase === "ready" && (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-500/10 p-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <p className="flex-1 text-sm font-bold text-emerald-700">
                {fileName ? fileName : "Intro video saved"}
              </p>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          )}

          {phase === "idle" && hasStoredVideo && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex w-full max-w-md items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant/60 px-3 py-2 text-sm font-semibold text-on-surface-variant hover:border-primary/60 hover:bg-primary/5"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Replace video
            </button>
          )}

          {phase === "error" && (
            <div className="flex items-center gap-3 rounded-xl bg-error-container/40 p-3">
              <XCircle className="h-5 w-5 text-error" />
              <p className="flex-1 text-sm text-error">{error}</p>
              <button type="button" onClick={reset} className="text-xs font-bold text-error">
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
      ) : (
        <div className="flex max-w-md gap-2">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://… or YouTube link"
            className="flex-1 rounded-lg bg-surface-container-highest px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <button
            type="button"
            onClick={useExternalUrl}
            className="rounded-lg bg-primary/10 px-4 py-2 text-sm font-bold text-primary hover:bg-primary/20"
          >
            Use
          </button>
          {hasStoredVideo && (
            <button
              type="button"
              onClick={reset}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
              aria-label="Remove intro video"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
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
        <span>{label}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
        <div
          className={`h-full rounded-full transition-all ${tone === "amber" ? "bg-amber-500" : "bg-primary"}`}
          style={{ width: `${Math.max(2, pct)}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-on-surface-variant">{hint}</p>
    </div>
  );
}
