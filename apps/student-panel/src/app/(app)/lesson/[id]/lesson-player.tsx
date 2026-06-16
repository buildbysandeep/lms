"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, PlayCircle, FileText, Download, ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateProgressAction } from "./actions";
import { VideoPlayer } from "@/components/media/video-player";
import { QuizRunner, type QuizState, type SanitizedQuiz } from "@/components/lesson/quiz-runner";

type Lesson = {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string | null;
  hlsUrl?: string | null;
  videoPosterUrl?: string | null;
  videoStatus?: string | null;
  resourceUrl: string | null;
  captionsUrl: string | null;
  durationMins: number;
  lessonType: string;
  body: unknown;
  quizState?: QuizState | null;
};

/** The server sends a sanitized quiz body (no answer keys) for QUIZ lessons. */
function parseQuizBody(body: unknown): SanitizedQuiz | null {
  if (!body || typeof body !== "object") return null;
  const o = body as SanitizedQuiz;
  if (!Array.isArray(o.questions) || o.questions.length === 0) return null;
  return o;
}

type OutlineLesson = {
  id: string;
  title: string;
  durationMins: number;
  lessonType: string;
  completed: boolean;
  percentWatched: number;
};

type Outline = Array<{ id: string; title: string; lessons: OutlineLesson[] }>;

type Progress = { percentWatched: number; lastPositionSec: number; completedAt: string | null };

export function LessonPlayer({
  lesson,
  outline,
  progress,
  prev,
  next,
  courseId,
}: {
  lesson: Lesson;
  outline: Outline;
  progress: Progress | null;
  prev: { id: string } | null;
  next: { id: string } | null;
  courseId: string;
}) {
  const [completed, setCompleted] = useState(!!progress?.completedAt);
  const [percent, setPercent] = useState(progress?.percentWatched ?? 0);
  const [pending, start] = useTransition();
  const quiz = lesson.lessonType === "QUIZ" ? parseQuizBody(lesson.body) : null;

  useEffect(() => {
    setCompleted(!!progress?.completedAt);
    setPercent(progress?.percentWatched ?? 0);
  }, [progress, lesson.id]);

  function markCompleted() {
    start(async () => {
      try {
        await updateProgressAction(lesson.id, { completed: true, percentWatched: 100 });
        setCompleted(true);
        setPercent(100);
        toast.success("Lesson marked as complete · +50 XP");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not update");
      }
    });
  }

  const totalLessons = outline.reduce((s, m) => s + m.lessons.length, 0);
  const completedLessons = outline.reduce(
    (s, m) => s + m.lessons.filter((l) => l.completed).length,
    0,
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-3xl bg-black">
          {lesson.videoStatus && lesson.videoStatus !== "READY" && !lesson.hlsUrl && !lesson.videoUrl ? (
            <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-primary to-primary-container text-white">
              <div className="text-center">
                <Loader2 className="mx-auto h-10 w-10 animate-spin" />
                <p className="mt-3 font-headline text-lg font-bold">Video is processing</p>
                <p className="text-sm text-white/80">
                  This lesson&apos;s video is still transcoding. Check back shortly.
                </p>
              </div>
            </div>
          ) : lesson.hlsUrl || lesson.videoUrl ? (
            <VideoPlayer
              hlsUrl={lesson.hlsUrl}
              src={lesson.videoUrl}
              poster={lesson.videoPosterUrl}
              captionsUrl={lesson.captionsUrl}
              startPositionSec={progress?.lastPositionSec ?? 0}
              className="aspect-video w-full"
              onSaveProgress={(currentTime, duration) => {
                if (!duration) return;
                const pct = Math.round((currentTime / duration) * 100);
                setPercent(pct);
                // fire-and-forget position save (interval / pause / tab-hide / unload)
                updateProgressAction(lesson.id, {
                  percentWatched: pct,
                  lastPositionSec: Math.round(currentTime),
                }).catch(() => {});
              }}
              onComplete={() => {
                if (completed) return;
                setCompleted(true);
                setPercent(100);
                updateProgressAction(lesson.id, { completed: true, percentWatched: 100 })
                  .then(() => toast.success("Lesson complete · +50 XP"))
                  .catch(() => {});
              }}
            />
          ) : quiz ? (
            <QuizRunner
              lessonId={lesson.id}
              quiz={quiz}
              state={lesson.quizState ?? null}
              alreadyCompleted={completed}
              onPassed={() => {
                setCompleted(true);
                setPercent(100);
              }}
            />
          ) : (
            <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-primary to-primary-container text-white">
              <div className="text-center">
                {lesson.lessonType === "QUIZ" ? (
                  <FileText className="mx-auto h-12 w-12" />
                ) : (
                  <PlayCircle className="mx-auto h-12 w-12" />
                )}
                <p className="mt-3 font-headline text-lg font-bold">
                  {lesson.lessonType} lesson
                </p>
                <p className="text-sm text-white/80">Video not available for this lesson</p>
              </div>
            </div>
          )}
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            {lesson.lessonType}
          </p>
          <h1 className="mt-1 font-headline text-3xl font-extrabold">{lesson.title}</h1>
          {lesson.description && (
            <p className="mt-2 text-on-surface-variant">{lesson.description}</p>
          )}
        </div>

        {lesson.lessonType === "READING" && typeof lesson.body === "string" && lesson.body && (
          <div className="surface-card p-6">
            <h3 className="mb-3 font-headline text-base font-extrabold">Article</h3>
            <div
              className="prose prose-sm max-w-none text-on-surface"
              dangerouslySetInnerHTML={{ __html: lesson.body }}
            />
          </div>
        )}

        {lesson.lessonType === "ASSIGNMENT" && lesson.body != null && (
          <AssignmentBlock body={lesson.body} />
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={markCompleted}
            disabled={pending || completed}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold ${
              completed
                ? "bg-emerald-500/20 text-emerald-700"
                : "soul-gradient text-white"
            } disabled:opacity-60`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {completed ? "Completed" : pending ? "Saving…" : "Mark as complete"}
          </button>
          {lesson.resourceUrl && (
            <a
              href={lesson.resourceUrl}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-bold hover:bg-surface-container-high"
            >
              <Download className="h-4 w-4" /> Resources
            </a>
          )}
          <Link
            href={`/learn/${courseId}`}
            className="ml-auto inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold hover:bg-surface-container-high"
          >
            Back to course
          </Link>
        </div>

        <div className="flex justify-between">
          <Link
            href={prev ? `/lesson/${prev.id}` : "#"}
            aria-disabled={!prev}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
              prev
                ? "bg-surface-container-high hover:bg-surface-container-highest"
                : "opacity-40 pointer-events-none bg-surface-container-high"
            }`}
          >
            <ArrowLeft className="h-4 w-4" /> Previous
          </Link>
          <Link
            href={next ? `/lesson/${next.id}` : "#"}
            aria-disabled={!next}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
              next
                ? "soul-gradient text-white"
                : "opacity-40 pointer-events-none bg-surface-container-high"
            }`}
          >
            Next <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="surface-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-headline text-sm font-bold uppercase tracking-widest text-on-surface-variant">
              Course outline
            </h3>
            <span className="text-xs font-bold text-primary">
              {completedLessons}/{totalLessons}
            </span>
          </div>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
            <div
              className="soul-gradient h-full rounded-full"
              style={{
                width: `${totalLessons ? (completedLessons / totalLessons) * 100 : 0}%`,
              }}
            />
          </div>

          <div className="max-h-[560px] overflow-auto scrollbar-thin">
            {outline.map((m) => (
              <div key={m.id} className="mb-3">
                <p className="px-2 py-1.5 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                  {m.title}
                </p>
                <ul className="space-y-0.5">
                  {m.lessons.map((l) => {
                    const isCurrent = l.id === lesson.id;
                    return (
                      <li key={l.id}>
                        <Link
                          href={`/lesson/${l.id}`}
                          className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm ${
                            isCurrent
                              ? "bg-primary/10 font-bold text-primary"
                              : "hover:bg-surface-container-high"
                          }`}
                        >
                          {l.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <PlayCircle className="h-4 w-4 text-on-surface-variant" />
                          )}
                          <span className="flex-1 truncate">{l.title}</span>
                          <span className="text-[10px] text-on-surface-variant">
                            {l.durationMins}m
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

type AssignmentBodyShape = { instructions?: string; allowedTypes?: string; dueDate?: string };

function AssignmentBlock({ body }: { body: unknown }) {
  const a = (body && typeof body === "object" ? body : {}) as AssignmentBodyShape;
  return (
    <div className="surface-card p-6">
      <h3 className="mb-3 font-headline text-base font-extrabold">Assignment</h3>
      {a.instructions ? (
        <p className="whitespace-pre-line text-sm text-on-surface">{a.instructions}</p>
      ) : (
        <p className="text-sm text-on-surface-variant">No instructions provided.</p>
      )}
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-on-surface-variant">
        {a.allowedTypes && (
          <span>
            <strong className="text-on-surface">Allowed:</strong> {a.allowedTypes}
          </span>
        )}
        {a.dueDate && (
          <span>
            <strong className="text-on-surface">Due:</strong> {a.dueDate}
          </span>
        )}
      </div>
    </div>
  );
}
