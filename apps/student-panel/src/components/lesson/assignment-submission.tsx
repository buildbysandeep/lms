"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, ExternalLink, Download, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { requestUploadAction, confirmUploadAction } from "@/lib/upload-actions";
import { submitAssignmentAction, type LessonSubmission } from "@/app/(app)/lesson/[id]/actions";

type UploadPhase = "idle" | "uploading" | "submitting";

function guessContentType(file: File): string {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  const map: Record<string, string> = {
    pdf: "application/pdf",
    zip: "application/zip",
    txt: "text/plain",
    md: "text/markdown",
    json: "application/json",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
  };
  return map[ext] ?? "application/octet-stream";
}

export function AssignmentSubmission({
  lessonId,
  allowedTypes,
  dueDate,
  initial,
  onSubmitted,
}: {
  lessonId: string;
  allowedTypes?: string | null;
  dueDate?: string | null;
  initial: LessonSubmission | null;
  onSubmitted?: (submission: LessonSubmission) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [phase, setPhase] = useState<UploadPhase>("idle");
  const [pct, setPct] = useState(0);
  const [submission, setSubmission] = useState<LessonSubmission | null>(initial);
  const [mounted, setMounted] = useState(false);

  const busy = phase !== "idle";

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!busy) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [busy]);

  useEffect(() => {
    if (!busy) return;
    const url = window.location.href;
    window.history.pushState({ uploadGuard: true }, "", url);
    const onPopState = () => {
      window.history.pushState({ uploadGuard: true }, "", url);
      toast.error("Please wait for your submission upload to finish");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [busy]);

  const accept =
    allowedTypes?.trim() ||
    ".pdf,.zip,.doc,.docx,.ppt,.pptx,.txt,.md,.json,.png,.jpg,.jpeg,.webp";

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

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.includes(".") ? `.${file.name.split(".").pop()!.toLowerCase()}` : "";
    const allowed = accept.split(",").map((s) => s.trim().toLowerCase());
    if (allowed.length > 0 && !allowed.some((a) => a === ext || a === ext.slice(1))) {
      toast.error(`File type not allowed. Accepted: ${accept}`);
      return;
    }

    setPhase("uploading");
    setPct(0);
    try {
      const ticket = await requestUploadAction({
        kind: "SUBMISSION",
        contentType: guessContentType(file),
        sizeBytes: file.size,
        originalName: file.name,
      });
      await putWithProgress(ticket.uploadUrl, file, ticket.headers);
      setPhase("submitting");
      await confirmUploadAction(ticket.assetId);
      const result = await submitAssignmentAction(lessonId, ticket.assetId);
      setSubmission(result);
      onSubmitted?.(result);
      toast.success("Assignment submitted");
    } catch (err) {
      const message =
        err instanceof Error && err.message && err.message !== "ERROR"
          ? err.message
          : "Upload failed";
      toast.error(message);
    } finally {
      setPhase("idle");
      setPct(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const uploadOverlay =
    busy && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="upload-guard-title"
            aria-describedby="upload-guard-desc"
          >
            <div className="mx-4 w-full max-w-sm rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-8 text-center shadow-2xl">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" aria-hidden />
              <p id="upload-guard-title" className="mt-4 font-headline text-lg font-extrabold text-on-surface">
                {phase === "submitting" ? "Submitting assignment…" : "Uploading assignment…"}
              </p>
              {phase === "uploading" && (
                <>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-primary">{pct}%</p>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-outline-variant/30">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-150"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </>
              )}
              <p id="upload-guard-desc" className="mt-4 text-sm text-on-surface-variant">
                Do not close this tab or leave this page until the upload finishes.
              </p>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {uploadOverlay}
      <div className="surface-card p-5" aria-busy={busy}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-extrabold text-on-surface">Your submission</h3>
          <p className="mt-1 text-xs text-on-surface-variant">
            Allowed types: {accept}
            {dueDate ? ` · Due ${dueDate}` : ""}
          </p>
        </div>
        {submission && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Submitted
          </span>
        )}
      </div>

      {submission ? (
        <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4">
          <p className="text-sm font-bold text-on-surface">{submission.fileName}</p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Submitted {new Date(submission.submittedAt).toLocaleString()}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={submission.previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/20"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Preview
            </a>
            <a
              href={submission.downloadUrl}
              download={submission.fileName}
              className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/50 px-3 py-2 text-xs font-bold hover:bg-surface-container-high"
            >
              <Download className="h-3.5 w-3.5" /> Download
            </a>
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container-high disabled:opacity-60"
            >
              Replace file
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-outline-variant/60 py-10 text-sm font-semibold text-on-surface-variant transition hover:border-primary/60 hover:bg-primary/5 disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
              Uploading… {pct}%
            </>
          ) : (
            <>
              <UploadCloud className="h-7 w-7 text-primary" />
              Upload your assignment
            </>
          )}
        </button>
      )}

      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleFile} />
    </div>
    </>
  );
}
