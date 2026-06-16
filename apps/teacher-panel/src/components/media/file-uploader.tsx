"use client";

/**
 * FileUploader — small presigned-PUT uploader for non-video assets
 * (captions .vtt/.srt and downloadable resources like PDF/zip/code).
 *
 * Flow: requestUploadAction (presign) → PUT to R2 → confirmUploadAction
 * (HEAD-verify + AV scan + mark READY). On success it returns the stored
 * object `key` (and public `url` when applicable) to the parent so it can be
 * persisted on the lesson.
 */
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, FileUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  requestUploadAction,
  confirmUploadAction,
  getAssetDownloadUrlAction,
  type UploadKind,
} from "@/lib/upload-actions";

export type UploadedFile = { key: string; url: string | null; name: string; assetId?: string };

function isImageFile(file: { name: string; type?: string; url?: string | null }) {
  if (file.type?.startsWith("image/")) return true;
  if (file.url && /\.(png|jpe?g|gif|webp|svg|avif)(\?|$)/i.test(file.url)) return true;
  return /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(file.name);
}

function fileFromCurrent(current?: { name?: string | null; url?: string | null; key?: string | null } | null) {
  if (!current?.url && !current?.key && !current?.name) return null;
  const name =
    current.name && current.name !== "resource"
      ? current.name
      : (current.key?.split("/").pop() ?? current.url?.split("/").pop() ?? "file");
  return { key: current.key ?? "", url: current.url ?? null, name };
}

export function FileUploader({
  kind,
  accept,
  label,
  current,
  onUploaded,
  onClear,
}: {
  kind: Extract<UploadKind, "CAPTION" | "RESOURCE">;
  accept: string;
  label: string;
  current?: { name?: string | null; url?: string | null; key?: string | null } | null;
  onUploaded: (file: UploadedFile) => void;
  onClear?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [done, setDone] = useState<UploadedFile | null>(() => fileFromCurrent(current));

  useEffect(() => {
    setDone(fileFromCurrent(current));
  }, [current?.name, current?.url, current?.key]);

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

  async function resolvePreviewUrl(assetId: string, file: File, publicUrl: string | null) {
    if (publicUrl) return publicUrl;
    if (!isImageFile({ name: file.name, type: file.type })) return null;
    try {
      const dl = await getAssetDownloadUrlAction(assetId);
      return dl.url;
    } catch {
      return previewRef.current;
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
      const ticket = await requestUploadAction({
        kind,
        contentType: file.type || (kind === "CAPTION" ? "text/vtt" : "application/octet-stream"),
        sizeBytes: file.size,
        originalName: file.name,
      });
      await putWithProgress(ticket.uploadUrl, file, ticket.headers);
      const confirmed = await confirmUploadAction(ticket.assetId);
      const preview = await resolvePreviewUrl(confirmed.assetId, file, confirmed.url);
      clearLocalPreview();
      const result: UploadedFile = {
        key: confirmed.key,
        url: preview ?? confirmed.url,
        name: file.name,
        assetId: confirmed.assetId,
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
    const imagePreviewUrl = isImageFile(done) ? done.url : null;
    return (
      <div className="space-y-2">
        {imagePreviewUrl && (
          <div className="relative overflow-hidden rounded-xl border border-outline-variant/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagePreviewUrl}
              alt={done.name}
              className="max-h-56 w-full bg-surface-container-lowest object-contain"
            />
          </div>
        )}
        <div className="flex items-center gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span className="flex-1 truncate font-medium">{done.name}</span>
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
        <div className="relative overflow-hidden rounded-xl border border-outline-variant/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Upload preview"
            className="max-h-56 w-full bg-surface-container-lowest object-contain"
          />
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
