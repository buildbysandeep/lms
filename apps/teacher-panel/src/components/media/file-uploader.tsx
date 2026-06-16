"use client";

/**
 * FileUploader — small presigned-PUT uploader for non-video assets
 * (captions .vtt/.srt and downloadable resources like PDF/zip/code).
 */
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, ExternalLink, FileArchive, FileText, FileUp, ImageIcon, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  requestUploadAction,
  confirmUploadAction,
  getAssetDownloadUrlAction,
  getAssetPreviewUrlAction,
  getLessonResourcePreviewAction,
  type UploadKind,
} from "@/lib/upload-actions";
import { mimeFromFileName } from "@/lib/mime";

export type UploadedFile = {
  key: string;
  url: string | null;
  name: string;
  assetId?: string;
  previewUrl?: string | null;
  downloadUrl?: string | null;
};

function isImageFile(file: { name: string; type?: string }) {
  if (file.type?.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(file.name);
}

function isPdfFile(name: string) {
  return /\.pdf$/i.test(name);
}

function fileFromCurrent(current?: { name?: string | null; url?: string | null; key?: string | null } | null) {
  if (!current?.url && !current?.key && !current?.name) return null;
  const name =
    current.name && current.name !== "resource"
      ? current.name
      : (current.key?.split("/").pop() ?? current.url?.split("/").pop() ?? "file");
  return {
    key: current.key ?? "",
    url: current.url ?? null,
    name,
    previewUrl: current.url ?? null,
    downloadUrl: current.url ?? null,
  };
}

export function FileUploader({
  kind,
  accept,
  label,
  current,
  lessonId,
  onUploaded,
  onClear,
  onUploadingChange,
}: {
  kind: Extract<UploadKind, "CAPTION" | "RESOURCE">;
  accept: string;
  label: string;
  current?: { name?: string | null; url?: string | null; key?: string | null } | null;
  /** When set (RESOURCE), reload signed preview/download URLs for an existing key. */
  lessonId?: string;
  onUploaded: (file: UploadedFile) => void;
  onClear?: () => void;
  onUploadingChange?: (busy: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [done, setDone] = useState<UploadedFile | null>(() => fileFromCurrent(current));

  useEffect(() => {
    onUploadingChange?.(busy);
  }, [busy, onUploadingChange]);

  useEffect(() => {
    setDone(fileFromCurrent(current));
  }, [current?.name, current?.url, current?.key]);

  // Load signed preview/download URLs when reopening a lesson with a stored resource key.
  useEffect(() => {
    if (kind !== "RESOURCE" || !lessonId || !current?.key) return;
    let cancelled = false;
    void (async () => {
      try {
        const urls = await getLessonResourcePreviewAction(lessonId);
        if (cancelled || !urls.previewUrl) return;
        setDone((prev) =>
          prev
            ? { ...prev, previewUrl: urls.previewUrl, downloadUrl: urls.downloadUrl, name: urls.name ?? prev.name }
            : {
                key: current.key ?? "",
                url: urls.previewUrl,
                name: urls.name ?? "resource",
                previewUrl: urls.previewUrl,
                downloadUrl: urls.downloadUrl,
              },
        );
      } catch {
        /* preview optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kind, lessonId, current?.key]);

  useEffect(
    () => () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
        previewRef.current = null;
      }
    },
    [],
  );

  function clearLocalPreview() {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    setPreviewUrl(null);
  }

  function setLocalPreview(file: File) {
    clearLocalPreview();
    if (!isImageFile({ name: file.name, type: file.type })) return;
    const objectUrl = URL.createObjectURL(file);
    previewRef.current = objectUrl;
    setPreviewUrl(objectUrl);
  }

  async function resolveAssetUrls(assetId: string, fileName: string, publicUrl: string | null) {
    if (publicUrl) {
      return { previewUrl: publicUrl, downloadUrl: publicUrl };
    }
    try {
      const [preview, download] = await Promise.all([
        getAssetPreviewUrlAction(assetId),
        getAssetDownloadUrlAction(assetId),
      ]);
      return { previewUrl: preview.url, downloadUrl: download.url };
    } catch {
      return { previewUrl: null, downloadUrl: null };
    }
  }

  async function putWithProgress(url: string, file: File, headers: Record<string, string>) {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", url);
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setPct(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`));
      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.send(file);
    });
  }

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setPct(0);
    setLocalPreview(file);
    try {
      const contentType = mimeFromFileName(file.name, file.type);
      const ticket = await requestUploadAction({
        kind,
        contentType,
        sizeBytes: file.size,
        originalName: file.name,
      });
      await putWithProgress(ticket.uploadUrl, file, ticket.headers);
      const confirmed = await confirmUploadAction(ticket.assetId);
      const urls =
        kind === "RESOURCE"
          ? await resolveAssetUrls(confirmed.assetId, file.name, confirmed.url)
          : { previewUrl: confirmed.url, downloadUrl: confirmed.url };
      clearLocalPreview();
      const result: UploadedFile = {
        key: confirmed.key,
        url: urls.previewUrl ?? confirmed.url,
        name: file.name,
        assetId: confirmed.assetId,
        previewUrl: urls.previewUrl,
        downloadUrl: urls.downloadUrl,
      };
      setDone(result);
      onUploaded(result);
      toast.success(`${label} uploaded`);
    } catch (err) {
      clearLocalPreview();
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  if (done) {
    const showPreview = kind === "RESOURCE" && Boolean(done.previewUrl || done.downloadUrl);
    const thumb = done.previewUrl && isImageFile({ name: done.name }) ? done.previewUrl : null;

    return (
      <div className="space-y-2">
        {thumb && (
          <div className="overflow-hidden rounded-xl border border-outline-variant/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb} alt={done.name} className="max-h-48 w-full bg-surface-container-lowest object-contain" />
          </div>
        )}
        {showPreview && !thumb && (
          <div className="flex items-center gap-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              {isPdfFile(done.name) ? (
                <FileText className="h-6 w-6 text-primary" />
              ) : isImageFile({ name: done.name }) ? (
                <ImageIcon className="h-6 w-6 text-primary" />
              ) : (
                <FileArchive className="h-6 w-6 text-primary" />
              )}
            </div>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-on-surface">{done.name}</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span className="min-w-0 flex-1 truncate font-medium">{done.name}</span>
          {showPreview && done.previewUrl && (
            <a
              href={done.previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary/20"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Preview
            </a>
          )}
          {showPreview && done.downloadUrl && (
            <a
              href={done.downloadUrl}
              download={done.name}
              className="inline-flex items-center gap-1 rounded-md border border-outline-variant/50 px-2.5 py-1 text-xs font-bold hover:bg-surface-container-high"
            >
              <Download className="h-3.5 w-3.5" /> Download
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              clearLocalPreview();
              setDone(null);
              onClear?.();
            }}
            className="rounded-md p-1 text-on-surface-variant hover:bg-surface-container"
            aria-label={`Remove ${label}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {previewUrl && (
        <div className="overflow-hidden rounded-xl border border-outline-variant/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="Upload preview" className="max-h-48 w-full bg-surface-container-lowest object-contain" />
        </div>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant/60 px-3 py-2.5 text-sm font-semibold text-on-surface-variant transition hover:border-primary/60 hover:bg-primary/5 disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-primary" /> Uploading… {pct}%
          </>
        ) : (
          <>
            <FileUp className="h-4 w-4 text-primary" /> {label}
          </>
        )}
      </button>
      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handle} />
    </div>
  );
}
