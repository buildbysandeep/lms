"use client";

/**
 * LessonEditor — slide-over drawer that edits a single lesson with
 * type-specific forms. Replaces the old window.prompt() flow.
 *
 * Features:
 *  - Per-type editors: Video (upload OR URL + captions), Reading (rich text),
 *    Quiz (question builder), Assignment (instructions + allowed types + due date)
 *  - Resource/attachment upload (any type)
 *  - Free-preview toggle, duration (auto-filled from video where available)
 *  - Debounced autosave with a live "Saving…/Saved" indicator
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { VideoUploader } from "@/components/media/video-uploader";
import { FileUploader } from "@/components/media/file-uploader";
import { QuizBuilder, emptyQuizBody, type QuizBody } from "./quiz-builder";
import { SubmissionPanel } from "./submission-panel";
import { RichTextEditor } from "./rich-text-editor";
import { updateLessonAction, type LessonPayload } from "@/app/(dashboard)/courses/actions";

export type EditorLesson = {
  id: string;
  title: string;
  description: string | null;
  durationMins: number;
  lessonType: "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";
  isPublished: boolean;
  isPreview?: boolean;
  videoUrl: string | null;
  videoStatus?: string | null;
  videoPosterUrl?: string | null;
  videoHlsUrl?: string | null;
  videoAssetId?: string | null;
  resourceUrl?: string | null;
  resourceKey?: string | null;
  captionsUrl?: string | null;
  captionsKey?: string | null;
  body?: unknown;
};

type SaveState = "idle" | "saving" | "saved" | "error";

type AssignmentBody = {
  instructions?: string;
  allowedTypes?: string;
  dueDate?: string;
};

export function LessonEditor({
  courseId,
  lesson,
  onClose,
  onSaved,
}: {
  courseId: string;
  lesson: EditorLesson;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(lesson.title);
  const [description, setDescription] = useState(lesson.description ?? "");
  const [lessonType, setLessonType] = useState(lesson.lessonType);
  const [durationMins, setDurationMins] = useState(lesson.durationMins);
  const [isPreview, setIsPreview] = useState(Boolean(lesson.isPreview));
  const [isPublished, setIsPublished] = useState(Boolean(lesson.isPublished));

  // Reading body (rich text HTML string)
  const [readingHtml, setReadingHtml] = useState<string>(
    lesson.lessonType === "READING" && typeof lesson.body === "string" ? lesson.body : "",
  );
  // Quiz body
  const [quizBody, setQuizBody] = useState<QuizBody>(
    lesson.lessonType === "QUIZ" && lesson.body && typeof lesson.body === "object"
      ? (lesson.body as QuizBody)
      : emptyQuizBody(),
  );
  // Assignment body
  const [assignment, setAssignment] = useState<AssignmentBody>(
    lesson.lessonType === "ASSIGNMENT" && lesson.body && typeof lesson.body === "object"
      ? (lesson.body as AssignmentBody)
      : {},
  );

  const [videoUrlInput, setVideoUrlInput] = useState(lesson.videoUrl ?? "");
  const [captions, setCaptions] = useState<{ key: string; url: string | null; name?: string | null } | null>(
    lesson.captionsKey ? { key: lesson.captionsKey, url: lesson.captionsUrl ?? null, name: "captions.vtt" } : null,
  );
  const [resource, setResource] = useState<{ key: string; url: string | null; name?: string | null } | null>(
    () => {
      if (!lesson.resourceUrl && !lesson.resourceKey) return null;
      const name =
        lesson.resourceKey?.split("/").pop() ??
        lesson.resourceUrl?.split("/").pop() ??
        "resource";
      return { key: lesson.resourceKey ?? "", url: lesson.resourceUrl ?? null, name };
    },
  );

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [fileUploadBusy, setFileUploadBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRender = useRef(true);

  const tryClose = useCallback(() => {
    if (fileUploadBusy) {
      toast.error("Please wait for the upload to finish");
      return;
    }
    onClose();
  }, [fileUploadBusy, onClose]);

  const persistResource = useCallback(
    async (key: string | null) => {
      setSaveState("saving");
      try {
        await updateLessonAction(lesson.id, courseId, {
          resourceKey: key,
          resourceUrl: null,
        });
        setSaveState("saved");
        onSaved();
      } catch (e) {
        setSaveState("error");
        toast.error(e instanceof Error ? e.message : "Failed to save resource");
        throw e;
      }
    },
    [lesson.id, courseId, onSaved],
  );

  const buildPayload = useCallback((): LessonPayload => {
    const payload: LessonPayload = {
      title: title.trim() || "Untitled lesson",
      description: description.trim() || null,
      lessonType,
      durationMins,
      isPreview,
      isPublished,
    };
    if (lessonType === "READING") payload.body = readingHtml;
    else if (lessonType === "QUIZ") payload.body = quizBody;
    else if (lessonType === "ASSIGNMENT") payload.body = assignment;
    else payload.body = null;

    if (lessonType === "VIDEO") {
      const embed = videoUrlInput.trim();
      if (embed) payload.videoUrl = embed;
      payload.captionsKey = captions?.key || null;
      payload.captionsUrl = captions?.url || null;
    }
    if (resource?.key) {
      payload.resourceKey = resource.key;
      payload.resourceUrl = null;
    } else if (resource?.url) {
      payload.resourceUrl = resource.url;
      payload.resourceKey = null;
    } else {
      payload.resourceUrl = null;
      payload.resourceKey = null;
    }
    return payload;
  }, [
    title,
    description,
    lessonType,
    durationMins,
    isPreview,
    isPublished,
    readingHtml,
    quizBody,
    assignment,
    videoUrlInput,
    captions,
    resource,
  ]);

  const save = useCallback(
    async (manual = false) => {
      setSaveState("saving");
      try {
        await updateLessonAction(lesson.id, courseId, buildPayload());
        setSaveState("saved");
        if (manual) toast.success("Lesson saved");
        onSaved();
      } catch (e) {
        setSaveState("error");
        toast.error(e instanceof Error ? e.message : "Save failed");
      }
    },
    [lesson.id, courseId, buildPayload, onSaved],
  );

  // Debounced autosave on any change.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setSaveState("saving");
    timer.current = setTimeout(() => void save(false), 900);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    title,
    description,
    lessonType,
    durationMins,
    isPreview,
    isPublished,
    readingHtml,
    JSON.stringify(quizBody),
    JSON.stringify(assignment),
    videoUrlInput,
    captions?.key,
    resource?.key,
    resource?.url,
  ]);

  return (
    <div className="fixed inset-0 z-50 flex !mt-0">
      {/* Scrim */}
      <button
        type="button"
        aria-label="Close editor"
        className="flex-1 bg-black/40 backdrop-blur-sm"
        onClick={tryClose}
      />
      {/* Drawer */}
      <div className="flex h-full w-full max-w-2xl flex-col bg-surface-container-lowest shadow-2xl">
        <header className="flex items-center gap-3 border-b border-outline-variant/40 px-6 py-4">
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Edit lesson</p>
            <h2 className="font-headline text-lg font-extrabold text-on-surface">{title || "Untitled"}</h2>
          </div>
          <SaveBadge state={saveState} />
          <button
            type="button"
            onClick={tryClose}
            className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <Field label="Lesson title">
            <input className="le-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Lesson type">
              <select
                className="le-input"
                value={lessonType}
                onChange={(e) => setLessonType(e.target.value as EditorLesson["lessonType"])}
              >
                <option value="VIDEO">Video</option>
                <option value="READING">Reading / Article</option>
                <option value="QUIZ">Quiz</option>
                <option value="ASSIGNMENT">Assignment</option>
              </select>
            </Field>
            <Field label="Duration (minutes)">
              <input
                type="number"
                min={0}
                className="le-input"
                value={durationMins}
                onChange={(e) => setDurationMins(Math.max(0, Number(e.target.value) || 0))}
              />
            </Field>
          </div>

          <Field label="Short description" hint="Shown under the lesson title">
            <textarea
              className="le-input min-h-[70px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
            />
          </Field>

          {/* Type-specific editors */}
          {lessonType === "VIDEO" && (
            <div className="space-y-4">
              <VideoUploader
                lessonId={lesson.id}
                initialStatus={(lesson.videoStatus as never) ?? null}
                initialPosterUrl={lesson.videoPosterUrl ?? null}
                initialPlaybackUrl={lesson.videoHlsUrl ?? lesson.videoUrl ?? null}
                initialAssetId={lesson.videoAssetId ?? null}
                onReady={(s) => {
                  if (s.durationSec) setDurationMins(Math.max(1, Math.round(s.durationSec / 60)));
                  onSaved();
                }}
              />
              <div className="rounded-xl border border-outline-variant/40 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  …or embed a URL
                </p>
                <input
                  className="le-input"
                  placeholder="https://youtube.com/watch?v=…  or  Vimeo URL"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                />
              </div>
              <Field label="Captions / subtitles (.vtt, .srt)">
                <FileUploader
                  kind="CAPTION"
                  accept=".vtt,.srt,text/vtt"
                  label="Upload captions"
                  current={captions ? { name: captions.name, url: captions.url } : null}
                  onUploaded={(f) => setCaptions(f)}
                  onClear={() => setCaptions(null)}
                />
              </Field>
            </div>
          )}

          {lessonType === "READING" && (
            <Field label="Article content">
              <RichTextEditor value={readingHtml} onChange={setReadingHtml} />
            </Field>
          )}

          {lessonType === "QUIZ" && <QuizBuilder value={quizBody} onChange={setQuizBody} />}

          {lessonType === "ASSIGNMENT" && (
            <div className="space-y-4">
              <Field label="Instructions">
                <textarea
                  className="le-input min-h-[120px]"
                  value={assignment.instructions ?? ""}
                  onChange={(e) => setAssignment((a) => ({ ...a, instructions: e.target.value }))}
                  placeholder="Describe what the student needs to submit…"
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Allowed file types" hint="e.g. .pdf,.zip,.docx">
                  <input
                    className="le-input"
                    value={assignment.allowedTypes ?? ""}
                    onChange={(e) => setAssignment((a) => ({ ...a, allowedTypes: e.target.value }))}
                    placeholder=".pdf,.zip"
                  />
                </Field>
                <Field label="Due date">
                  <input
                    type="date"
                    className="le-input"
                    value={assignment.dueDate ?? ""}
                    onChange={(e) => setAssignment((a) => ({ ...a, dueDate: e.target.value }))}
                  />
                </Field>
              </div>
              <Field label="Student submissions" hint="Uploaded files from enrolled students (per student, per lesson)">
                <SubmissionPanel lessonId={lesson.id} />
              </Field>
            </div>
          )}

          {/* Downloadable resource (all types) */}
          <Field label="Downloadable resource" hint="PDF, zip, code files — optional">
            <FileUploader
              kind="RESOURCE"
              accept=".pdf,.zip,.doc,.docx,.ppt,.pptx,.txt,.md,.json,.png,.jpg"
              label="Upload resource"
              lessonId={lesson.id}
              current={
                resource
                  ? { name: resource.name, url: resource.url, key: resource.key || undefined }
                  : null
              }
              onUploadingChange={setFileUploadBusy}
              onUploaded={async (f) => {
                setResource({ key: f.key, url: null, name: f.name });
                await persistResource(f.key);
              }}
              onClear={async () => {
                setResource(null);
                await persistResource(null);
              }}
            />
          </Field>

          {/* Publish toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-outline-variant/40 p-4">
            <div>
              <p className="text-sm font-bold text-on-surface">Published</p>
              <p className="text-xs text-on-surface-variant">
                Make this lesson visible to enrolled students. Drafts stay hidden until published.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-5 w-5"
            />
          </label>

          {/* Free preview toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-outline-variant/40 p-4">
            <div>
              <p className="text-sm font-bold text-on-surface">Free preview</p>
              <p className="text-xs text-on-surface-variant">
                Let non-enrolled students watch this lesson on the course page
              </p>
            </div>
            <input
              type="checkbox"
              checked={isPreview}
              onChange={(e) => setIsPreview(e.target.checked)}
              className="h-5 w-5"
            />
          </label>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-outline-variant/40 px-6 py-4">
          <span className="text-xs text-on-surface-variant">Changes save automatically</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={tryClose}
              className="rounded-xl border border-outline-variant/50 px-4 py-2.5 text-sm font-bold text-on-surface-variant hover:bg-surface-container"
            >
              Close
            </button>
            <button
              type="button"
              disabled={fileUploadBusy}
              onClick={async () => {
                if (fileUploadBusy) return;
                await save(true);
                tryClose();
              }}
              className="soul-gradient rounded-xl px-5 py-2.5 text-sm font-bold text-white"
            >
              {saveState === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save now"}
            </button>
          </div>
        </footer>
      </div>

      <style>{`
        .le-input {
          width: 100%;
          padding: 0.625rem 0.875rem;
          border-radius: 0.625rem;
          background: rgb(217 227 244 / 0.5);
          border: 1px solid transparent;
          font-size: 0.875rem;
          color: #121c28;
        }
        .le-input:focus { outline: none; border-color: rgba(0,74,198,0.4); background: #fff; }
      `}</style>
    </div>
  );
}

function SaveBadge({ state }: { state: SaveState }) {
  if (state === "saving")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
      </span>
    );
  if (state === "saved")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
        <Check className="h-3.5 w-3.5" /> Saved
      </span>
    );
  if (state === "error")
    return <span className="text-xs font-semibold text-error">Save failed</span>;
  return null;
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-on-surface-variant">{label}</span>
      {children}
      {hint && <span className="block text-xs text-on-surface-variant">{hint}</span>}
    </label>
  );
}
