import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@lms/ui";
import { api } from "@/lib/api";

type Mode = "upload" | "url";

type Presign = {
  assetId: string;
  uploadUrl: string;
  headers: Record<string, string>;
};

type Confirm = { url: string | null };

/**
 * Choose an image by uploading a file (to R2, served via CDN) OR pasting a URL.
 * Returns the resolved public URL via `onChange`.
 */
export function ImagePicker({
  value,
  onChange,
  label = "Image",
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
}) {
  const [mode, setMode] = useState<Mode>("upload");
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [urlDraft, setUrlDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function putWithProgress(url: string, file: File, headers: Record<string, string>) {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", url);
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`));
      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.send(file);
    });
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    setBusy(true);
    setPct(0);
    try {
      const { data: ticket } = await api.post<Presign>("/media/uploads", {
        kind: "IMAGE",
        contentType: file.type,
        sizeBytes: file.size,
        originalName: file.name,
        isPublic: true,
      });
      await putWithProgress(ticket.uploadUrl, file, ticket.headers);
      const { data: confirmed } = await api.post<Confirm>(`/media/uploads/${ticket.assetId}/confirm`, {});
      if (!confirmed.url) {
        toast.error("Upload completed but no public URL returned. Check R2_PUBLIC_BASE_URL.");
        return;
      }
      onChange(confirmed.url);
      toast.success(`${label} uploaded`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      {value ? (
        <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-xl border border-outline-variant/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label} className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={(e) => {
              if (e.detail === 0) return;
              onChange(null);
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            aria-label="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex aspect-video w-full max-w-sm items-center justify-center rounded-xl border border-dashed border-outline-variant/50 bg-surface-container-low">
          <ImagePlus className="h-8 w-8 text-on-surface-variant/50" />
        </div>
      )}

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
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex w-full max-w-sm items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant/60 px-3 py-2.5 text-sm font-semibold text-on-surface-variant transition hover:border-primary/60 hover:bg-primary/5 disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-primary" /> Uploading… {pct}%
            </>
          ) : (
            <>
              <UploadCloud className="h-4 w-4 text-primary" /> Choose an image (JPG, PNG, WebP)
            </>
          )}
        </button>
      ) : (
        <div className="flex max-w-sm gap-2">
          <Input
            type="url"
            value={urlDraft}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUrlDraft(e.target.value)}
            placeholder="https://…"
          />
          <button
            type="button"
            onClick={() => {
              if (urlDraft.trim()) {
                onChange(urlDraft.trim());
                setUrlDraft("");
              }
            }}
            className="shrink-0 rounded-lg bg-primary/10 px-4 py-2 text-sm font-bold text-primary hover:bg-primary/20"
          >
            Use
          </button>
        </div>
      )}

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}
