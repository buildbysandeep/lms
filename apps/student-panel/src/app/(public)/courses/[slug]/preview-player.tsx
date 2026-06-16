"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { VideoPlayer } from "@/components/media/video-player";
import { LESSON_TYPE_META, normalizeLessonType } from "@/components/curriculum/lesson-type-utils";

export type PreviewLesson = {
  id: string;
  title: string;
  lessonType: string;
  previewHlsUrl?: string | null;
  previewVideoUrl?: string | null;
  previewPosterUrl?: string | null;
  previewDescription?: string | null;
  previewBody?: string | null;
  previewInstructions?: string | null;
};

export function PreviewDrawer({
  lesson,
  onClose,
}: {
  lesson: PreviewLesson | null;
  onClose: () => void;
}) {
  const open = Boolean(lesson);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!lesson) return null;

  const type = normalizeLessonType(lesson.lessonType);
  const meta = LESSON_TYPE_META[type];
  const TypeIcon = meta.Icon;
  const hasVideo = Boolean(lesson.previewHlsUrl || lesson.previewVideoUrl);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="preview-title">
      <button
        type="button"
        aria-label="Close preview overlay"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      // right side drawer
      <aside className="right-0 top-0 absolute flex h-full w-full max-w-xl flex-col border-l border-outline-variant/40 bg-surface-container-lowest shadow-2xl">
        <header className="flex items-start gap-3 border-b border-outline-variant/40 px-5 py-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.bg}`}>
            <TypeIcon className={`h-5 w-5 ${meta.accent}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Free preview</p>
            <h2 id="preview-title" className="font-headline text-lg font-extrabold text-on-surface">
              {lesson.title}
            </h2>
            <p className="text-xs text-on-surface-variant">{meta.label} lesson</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container-high"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto">
          {type === "VIDEO" && hasVideo && (
            <VideoPlayer
              hlsUrl={lesson.previewHlsUrl}
              src={lesson.previewVideoUrl}
              poster={lesson.previewPosterUrl}
              className="aspect-video w-full bg-black"
            />
          )}

          {type === "VIDEO" && !hasVideo && (
            <div className="flex aspect-video items-center justify-center bg-surface-container-low p-6 text-center">
              <p className="text-sm text-on-surface-variant">
                Video preview is not available for this lesson yet.
              </p>
            </div>
          )}

          <div className="space-y-4 p-5">
            {lesson.previewDescription && (
              <p className="text-sm leading-relaxed text-on-surface-variant">{lesson.previewDescription}</p>
            )}

            {type === "READING" && lesson.previewBody && (
              <div
                className="prose prose-sm max-w-none rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-4 text-on-surface"
                dangerouslySetInnerHTML={{ __html: lesson.previewBody }}
              />
            )}

            {type === "ASSIGNMENT" && lesson.previewInstructions && (
              <div className="rounded-xl border border-outline-variant/30 bg-amber-500/5 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-800">Instructions</p>
                <p className="whitespace-pre-line text-sm text-on-surface">{lesson.previewInstructions}</p>
              </div>
            )}

            {type === "QUIZ" && (
              <div className="rounded-xl border border-dashed border-outline-variant/50 p-6 text-center text-sm text-on-surface-variant">
                Enroll to take this quiz and track your progress.
              </div>
            )}

            {type === "READING" && !lesson.previewBody && !lesson.previewDescription && (
              <p className="text-sm text-on-surface-variant">Enroll to read the full article.</p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

/** @deprecated Use PreviewDrawer via PublicCurriculum */
export function PreviewButton({
  title,
  hlsUrl,
  videoUrl,
  posterUrl,
}: {
  title: string;
  hlsUrl: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
}) {
  const [lesson, setLesson] = useState<PreviewLesson | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={() =>
          setLesson({
            id: "preview",
            title,
            lessonType: "VIDEO",
            previewHlsUrl: hlsUrl,
            previewVideoUrl: videoUrl,
            previewPosterUrl: posterUrl,
          })
        }
        className="chip bg-emerald-100 text-emerald-800"
      >
        Preview
      </button>
      <PreviewDrawer lesson={lesson} onClose={() => setLesson(null)} />
    </>
  );
}
