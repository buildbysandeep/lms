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
import { useRef, useState } from "react";
import { CheckCircle2, FileUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  requestUploadAction,
  confirmUploadAction,
  type UploadKind,
} from "@/lib/upload-actions";

export type UploadedFile = { key: string; url: string | null; name: string };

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
  current?: { name?: string | null; url?: string | null } | null;
  onUploaded: (file: UploadedFile) => void;
  onClear?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState<UploadedFile | null>(
    current?.name ? { key: "", url: current.url ?? null, name: current.name } : null,
  );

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
    try {
      const ticket = await requestUploadAction({
        kind,
        contentType: file.type || (kind === "CAPTION" ? "text/vtt" : "application/octet-stream"),
        sizeBytes: file.size,
        originalName: file.name,
      });
      await putWithProgress(ticket.uploadUrl, file, ticket.headers);
      const confirmed = await confirmUploadAction(ticket.assetId);
      const result: UploadedFile = { key: confirmed.key, url: confirmed.url, name: file.name };
      setDone(result);
      onUploaded(result);
      toast.success(`${label} uploaded`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        <span className="flex-1 truncate font-medium">{done.name}</span>
        <button
          type="button"
          onClick={() => {
            setDone(null);
            onClear?.();
          }}
          className="rounded-md p-1 text-on-surface-variant hover:bg-surface-container"
          aria-label={`Remove ${label}`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <>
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
    </>
  );
}
