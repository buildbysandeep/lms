"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, Loader2, Users } from "lucide-react";
import { listLessonSubmissionsAction, type TeacherSubmission } from "@/app/(dashboard)/courses/actions";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function SubmissionPanel({ lessonId }: { lessonId: string }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    lessonTitle: string;
    submissions: TeacherSubmission[];
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await listLessonSubmissionsAction(lessonId);
        if (!cancelled) setData({ lessonTitle: res.lessonTitle, submissions: res.submissions });
      } catch {
        if (!cancelled) setData({ lessonTitle: "", submissions: [] });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-outline-variant/40 p-4 text-sm text-on-surface-variant">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading student submissions…
      </div>
    );
  }

  if (!data || data.submissions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant/50 p-6 text-center text-sm text-on-surface-variant">
        <Users className="mx-auto mb-2 h-8 w-8 opacity-40" />
        No student submissions yet for this assignment.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
        Student submissions ({data.submissions.length})
      </p>
      <ul className="divide-y divide-outline-variant/30 overflow-hidden rounded-xl border border-outline-variant/40">
        {data.submissions.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 bg-surface-container-lowest px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-on-surface">{s.studentName}</p>
              <p className="truncate text-xs text-on-surface-variant">{s.studentEmail}</p>
              <p className="mt-1 truncate text-sm text-on-surface">{s.fileName}</p>
              <p className="text-[11px] text-on-surface-variant">
                {formatBytes(s.sizeBytes)} · {new Date(s.submittedAt).toLocaleString()}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <a
                href={s.previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Preview
              </a>
              <a
                href={s.downloadUrl}
                download={s.fileName}
                className="inline-flex items-center gap-1 rounded-lg border border-outline-variant/50 px-3 py-1.5 text-xs font-bold hover:bg-surface-container-high"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
