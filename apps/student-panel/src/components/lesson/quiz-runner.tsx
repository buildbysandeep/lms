"use client";

/**
 * QuizRunner — renders a secure quiz.
 *
 * The server sends only sanitized questions (no answer keys). The runner:
 *   - starts an attempt (server records startedAt for time-limit enforcement)
 *   - supports MCQ / True-False (radio) and Short-answer (text)
 *   - shows a live countdown when a time limit exists (server is authoritative)
 *   - on submit, the SERVER grades and returns per-question correctness +
 *     explanations, which we reveal only afterwards
 *   - enforces attempts-left (server also enforces; UI mirrors it)
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  startQuizAction,
  submitQuizAction,
  type QuizQuestionResult,
  type QuizSubmitResult,
} from "@/app/(app)/lesson/[id]/actions";

type SafeQuestion = { id: string; type: "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER"; prompt: string; choices: string[] };

export type QuizState = {
  passThresholdPct: number;
  maxAttempts: number | null;
  timeLimitMins: number | null;
  attemptsUsed: number;
  attemptsLeft: number | null;
  locked: boolean;
  lastScorePct: number | null;
  passed: boolean;
};

export type SanitizedQuiz = {
  passThresholdPct: number;
  maxAttempts: number | null;
  timeLimitMins: number | null;
  questions: SafeQuestion[];
};

type Phase = "intro" | "active" | "result";

export function QuizRunner({
  lessonId,
  quiz,
  state,
  alreadyCompleted,
  onPassed,
}: {
  lessonId: string;
  quiz: SanitizedQuiz;
  state: QuizState | null;
  alreadyCompleted: boolean;
  onPassed: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(alreadyCompleted || state?.passed ? "result" : "intro");
  const [answers, setAnswers] = useState<Array<number | string>>(() =>
    quiz.questions.map((q) => (q.type === "SHORT_ANSWER" ? "" : -1)),
  );
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(state?.attemptsLeft ?? null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const locked = (attemptsLeft != null && attemptsLeft <= 0) || Boolean(state?.locked);

  // Countdown tick.
  useEffect(() => {
    if (phase !== "active" || !deadline) return;
    tickRef.current = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [phase, deadline]);

  const submit = useCallback(
    async (auto = false) => {
      setSubmitting(true);
      try {
        const res = await submitQuizAction(lessonId, answers);
        setResult(res);
        setPhase("result");
        if ("attemptsLeft" in res && res.attemptsLeft !== undefined) setAttemptsLeft(res.attemptsLeft);
        if (res.passed) {
          toast.success(`Passed · ${res.scorePct}%`);
          onPassed();
        } else if (auto || res.timeExpired) {
          toast.error("Time's up — attempt submitted");
        } else {
          toast.error(`Scored ${res.scorePct}% · need ${res.requiredPct}%`);
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not submit quiz");
      } finally {
        setSubmitting(false);
      }
    },
    [answers, lessonId, onPassed],
  );

  // Auto-submit when the timer hits zero.
  useEffect(() => {
    if (phase === "active" && deadline && now >= deadline && !submitting) {
      void submit(true);
    }
  }, [now, deadline, phase, submitting, submit]);

  async function beginAttempt() {
    setStarting(true);
    try {
      const res = await startQuizAction(lessonId);
      if (res.alreadyPassed) {
        setPhase("result");
        return;
      }
      setAttemptsLeft(res.attemptsLeft);
      if (res.deadline) setDeadline(new Date(res.deadline).getTime());
      setAnswers(quiz.questions.map((q) => (q.type === "SHORT_ANSWER" ? "" : -1)));
      setResult(null);
      setNow(Date.now());
      setPhase("active");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start quiz");
    } finally {
      setStarting(false);
    }
  }

  const remainingMs = deadline ? Math.max(0, deadline - now) : null;

  // ---- INTRO ----
  if (phase === "intro") {
    return (
      <div className="surface-card p-6">
        <h3 className="font-headline text-lg font-extrabold">Quiz</h3>
        <ul className="mt-3 space-y-1.5 text-sm text-on-surface-variant">
          <li>• {quiz.questions.length} questions</li>
          <li>• Pass score: {quiz.passThresholdPct}%</li>
          {quiz.timeLimitMins != null && <li>• Time limit: {quiz.timeLimitMins} min</li>}
          <li>
            • Attempts:{" "}
            {quiz.maxAttempts != null
              ? `${attemptsLeft ?? quiz.maxAttempts} of ${quiz.maxAttempts} left`
              : "Unlimited"}
          </li>
        </ul>
        {locked ? (
          <p className="mt-4 rounded-lg bg-error-container/40 px-4 py-3 text-sm font-semibold text-error">
            No attempts remaining.
          </p>
        ) : (
          <button
            type="button"
            disabled={starting}
            onClick={beginAttempt}
            className="soul-gradient mt-5 rounded-full px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {starting ? "Starting…" : "Start quiz"}
          </button>
        )}
      </div>
    );
  }

  // ---- RESULT ----
  if (phase === "result") {
    const passed = result?.passed ?? state?.passed ?? alreadyCompleted;
    const score = result?.scorePct ?? state?.lastScorePct ?? null;
    const resultsById = new Map<string, QuizQuestionResult>(
      (result?.results ?? []).map((r) => [r.id, r]),
    );
    const canRetry = !passed && !locked && (attemptsLeft == null || attemptsLeft > 0);
    return (
      <div className="surface-card p-6">
        <div className="flex items-center gap-3">
          {passed ? (
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          ) : (
            <XCircle className="h-7 w-7 text-error" />
          )}
          <div>
            <h3 className="font-headline text-lg font-extrabold">
              {passed ? "Passed" : "Not passed"}
            </h3>
            <p className="text-sm text-on-surface-variant">
              {score != null ? `Score ${score}%` : ""} · need {quiz.passThresholdPct}%
              {result && !result.passed && result.timeExpired ? " · time expired" : ""}
            </p>
          </div>
        </div>

        {/* Per-question review (revealed only after submit) */}
        {result?.results && result.results.length > 0 && (
          <ul className="mt-5 space-y-3">
            {quiz.questions.map((q, qi) => {
              const r = resultsById.get(q.id);
              if (!r) return null;
              const correctLabel =
                q.type === "SHORT_ANSWER"
                  ? r.correctText
                  : r.correctIndex != null
                    ? q.choices[r.correctIndex]
                    : null;
              return (
                <li
                  key={q.id}
                  className={`rounded-xl border p-3 ${
                    r.correct ? "border-emerald-500/40 bg-emerald-500/5" : "border-error/40 bg-error/5"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {r.correct ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-semibold">
                        {qi + 1}. {q.prompt}
                      </p>
                      {!r.correct && correctLabel != null && (
                        <p className="mt-1 text-xs text-on-surface-variant">
                          Correct answer: <span className="font-semibold">{correctLabel}</span>
                        </p>
                      )}
                      {r.explanation && (
                        <p className="mt-1 text-xs italic text-on-surface-variant">{r.explanation}</p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!passed && (
          <p className="mt-4 text-sm text-on-surface-variant">
            {attemptsLeft != null ? `${attemptsLeft} attempt(s) left.` : ""}
          </p>
        )}
        {canRetry && (
          <button
            type="button"
            disabled={starting}
            onClick={beginAttempt}
            className="soul-gradient mt-4 rounded-full px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {starting ? "Starting…" : "Try again"}
          </button>
        )}
      </div>
    );
  }

  // ---- ACTIVE ----
  return (
    <div className="surface-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-headline text-lg font-extrabold">Quiz</h3>
        {remainingMs != null && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${
              remainingMs < 30_000 ? "bg-error/10 text-error" : "bg-surface-container-high text-on-surface"
            }`}
          >
            <Clock className="h-4 w-4" /> {fmtClock(remainingMs)}
          </span>
        )}
      </div>

      <ul className="space-y-6">
        {quiz.questions.map((q, qi) => (
          <li key={q.id} className="rounded-2xl border border-outline-variant/40 p-4">
            <p className="font-semibold">
              {qi + 1}. {q.prompt}
            </p>
            {q.type === "SHORT_ANSWER" ? (
              <input
                type="text"
                value={(answers[qi] as string) ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => prev.map((a, i) => (i === qi ? e.target.value : a)))
                }
                placeholder="Type your answer"
                className="mt-3 w-full rounded-lg border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            ) : (
              <div className="mt-3 space-y-2">
                {q.choices.map((c, ci) => (
                  <label
                    key={ci}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-surface-container-high"
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={answers[qi] === ci}
                      onChange={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? ci : a)))}
                    />
                    <span className="text-sm">{c}</span>
                  </label>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={submitting}
        onClick={() => void submit(false)}
        className="soul-gradient mt-6 w-full rounded-full py-3 text-sm font-bold text-white disabled:opacity-60"
      >
        {submitting ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
          </span>
        ) : (
          "Submit quiz"
        )}
      </button>
    </div>
  );
}

function fmtClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
