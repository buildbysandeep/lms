"use client";

import { ExternalLink, Download, FileText, FileArchive, ImageIcon } from "lucide-react";

export type LessonResource = {
  id: string;
  name: string;
  contentType: string | null;
  previewUrl: string | null;
  downloadUrl: string | null;
  isImage: boolean;
  isPdf: boolean;
};

function ResourceIcon({ resource }: { resource: LessonResource }) {
  if (resource.isImage) return <ImageIcon className="h-8 w-8 text-primary" />;
  if (resource.isPdf) return <FileText className="h-8 w-8 text-primary" />;
  return <FileArchive className="h-8 w-8 text-primary" />;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ResourceGrid({ resources }: { resources: LessonResource[] }) {
  if (resources.length === 0) return null;

  return (
    <div className="surface-card p-5">
      <h3 className="mb-4 font-headline text-base font-extrabold text-on-surface">
        Downloadable resources
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {resources.map((r) => (
          <div
            key={r.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest"
          >
            <div className="flex items-center gap-3 border-b border-outline-variant/30 p-4">
              {r.isImage && r.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={r.previewUrl}
                  alt={r.name}
                  className="h-14 w-14 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <ResourceIcon resource={r} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-on-surface">{r.name}</p>
                {r.contentType && (
                  <p className="truncate text-xs text-on-surface-variant">{r.contentType}</p>
                )}
              </div>
            </div>
            <div className="flex gap-2 p-3">
              {r.previewUrl && (
                <a
                  href={r.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/20"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Preview
                </a>
              )}
              {r.downloadUrl && (
                <a
                  href={r.downloadUrl}
                  download={r.name}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-outline-variant/50 px-3 py-2 text-xs font-bold text-on-surface hover:bg-surface-container-high"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export { formatBytes };
