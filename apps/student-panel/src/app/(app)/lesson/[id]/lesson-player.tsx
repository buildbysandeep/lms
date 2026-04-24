"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, PlayCircle, FileText, Download, ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { submitQuizAction, updateProgressAction } from "./actions";

type QuizQuestion = { id: string; prompt: string; choices: string[]; correctIndex: number };
type QuizBody = { passThresholdPct?: number; questions: QuizQuestion[] };

type Lesson = {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string | null;
  resourceUrl: string | null;
  captionsUrl: string | null;
  durationMins: number;
  lessonType: string;
  body: unknown;
};

function parseQuizBody(body: unknown): QuizBody | null {
  if (!body || typeof body !== "object") return null;
  const o = body as QuizBody;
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
  const [quizAnswers, setQuizAnswers] = useState<number[]>(() =>
    quiz ? quiz.questions.map(() => 0) : [],
  );
  const [quizResult, setQuizResult] = useState<{ scorePct: number; requiredPct: number } | null>(null);

  useEffect(() => {
    setCompleted(!!progress?.completedAt);
    setPercent(progress?.percentWatched ?? 0);
  }, [progress, lesson.id]);

  useEffect(() => {
    if (quiz) {
      setQuizAnswers(quiz.questions.map(() => 0));
      setQuizResult(null);
    }
  }, [lesson.id, quiz?.questions.length]);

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
          {lesson.videoUrl ? (
            <video
              controls
              className="aspect-video w-full"
              src={lesson.videoUrl}
              poster={undefined}
              onTimeUpdate={(e) => {
                const el = e.currentTarget;
                if (!el.duration) return;
                const pct = Math.round((el.currentTime / el.duration) * 100);
                if (pct - percent >= 10 || pct === 100) {
                  setPercent(pct);
                  // fire-and-forget
                  updateProgressAction(lesson.id, {
                    percentWatched: pct,
                    lastPositionSec: Math.round(el.currentTime),
                  }).catch(() => {});
                }
              }}
            />
          ) : quiz ? (
            <div className="surface-card text-on-surface max-h-[520px] overflow-auto p-6">
              <h3 className="font-headline text-lg font-extrabold">Quiz</h3>
              <p className="mt-1 text-sm text-on-surface-variant">
                Pass score: {quiz.passThresholdPct ?? 70}% · Select the best answer for each question.
              </p>
              <ul className="mt-4 space-y-6">
                {quiz.questions.map((q, qi) => (
                  <li key={q.id} className="rounded-2xl border border-outline-variant/40 p-4">
                    <p className="font-semibold">
                      {qi + 1}. {q.prompt}
                    </p>
                    <div className="mt-3 space-y-2">
                      {q.choices.map((c, ci) => (
                        <label
                          key={ci}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-surface-container-high"
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={quizAnswers[qi] === ci}
                            onChange={() =>
                              setQuizAnswers((prev) => {
                                const next = [...prev];
                                next[qi] = ci;
                                return next;
                              })
                            }
                          />
                          <span className="text-sm">{c}</span>
                        </label>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {quizResult ? (
                <p className="mt-4 text-sm font-bold text-amber-700">
                  Score {quizResult.scorePct}% — need {quizResult.requiredPct}% to pass. Try again.
                </p>
              ) : null}
              <button
                type="button"
                disabled={pending || completed}
                onClick={() =>
                  start(async () => {
                    try {
                      const res = await submitQuizAction(lesson.id, quizAnswers);
                      if ("passed" in res && res.passed === false) {
                        setQuizResult({ scorePct: res.scorePct, requiredPct: res.requiredPct });
                        toast.error(`Need ${res.requiredPct}% to pass`);
                        return;
                      }
                      setCompleted(true);
                      setPercent(100);
                      setQuizResult(null);
                      toast.success("Quiz passed · lesson complete");
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Quiz submit failed");
                    }
                  })
                }
                className="soul-gradient mt-4 w-full rounded-full py-3 text-sm font-bold text-white disabled:opacity-60"
              >
                {pending ? "Submitting…" : completed ? "Completed" : "Submit quiz"}
              </button>
            </div>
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

        {lesson.body != null && lesson.lessonType !== "QUIZ" && (
          <div className="surface-card p-6">
            <h3 className="mb-3 font-headline text-base font-extrabold">Lesson notes</h3>
            <div className="prose prose-sm max-w-none text-on-surface-variant whitespace-pre-line">
              {typeof lesson.body === "string" ? lesson.body : JSON.stringify(lesson.body, null, 2)}
            </div>
          </div>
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
