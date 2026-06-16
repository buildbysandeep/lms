"use client";

/**
 * QuizBuilder — authors the JSON `body` for a QUIZ lesson.
 *
 * Body shape (consumed by the student lesson service / player):
 * {
 *   passThresholdPct: number,
 *   maxAttempts?: number,
 *   timeLimitMins?: number,
 *   questions: [{
 *     id: string,
 *     type: "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER",
 *     prompt: string,
 *     choices: string[],        // MCQ/TF
 *     correctIndex: number,     // MCQ/TF
 *     correctText?: string,     // SHORT_ANSWER
 *     explanation?: string,
 *   }]
 * }
 */
import { useState } from "react";
import { GripVertical, Plus, Trash2 } from "lucide-react";

export type QuestionType = "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER";

export type QuizQuestion = {
  id: string;
  type: QuestionType;
  prompt: string;
  choices: string[];
  correctIndex: number;
  correctText?: string;
  explanation?: string;
};

export type QuizBody = {
  passThresholdPct: number;
  maxAttempts?: number;
  timeLimitMins?: number;
  questions: QuizQuestion[];
};

const uid = () => Math.random().toString(36).slice(2, 10);

function blankQuestion(type: QuestionType = "MCQ"): QuizQuestion {
  if (type === "TRUE_FALSE") {
    return { id: uid(), type, prompt: "", choices: ["True", "False"], correctIndex: 0 };
  }
  if (type === "SHORT_ANSWER") {
    return { id: uid(), type, prompt: "", choices: [], correctIndex: 0, correctText: "" };
  }
  return { id: uid(), type, prompt: "", choices: ["", ""], correctIndex: 0 };
}

export function emptyQuizBody(): QuizBody {
  return { passThresholdPct: 70, maxAttempts: 3, questions: [blankQuestion()] };
}

export function QuizBuilder({
  value,
  onChange,
}: {
  value: QuizBody;
  onChange: (v: QuizBody) => void;
}) {
  const [body, setBody] = useState<QuizBody>(value ?? emptyQuizBody());

  function commit(next: QuizBody) {
    setBody(next);
    onChange(next);
  }

  function updateQuestion(qi: number, patch: Partial<QuizQuestion>) {
    const questions = body.questions.map((q, i) => (i === qi ? { ...q, ...patch } : q));
    commit({ ...body, questions });
  }

  function setType(qi: number, type: QuestionType) {
    commit({
      ...body,
      questions: body.questions.map((q, i) =>
        i === qi ? { ...blankQuestion(type), id: q.id, prompt: q.prompt } : q,
      ),
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Labeled label="Pass score (%)">
          <input
            type="number"
            min={0}
            max={100}
            value={body.passThresholdPct}
            onChange={(e) => commit({ ...body, passThresholdPct: Number(e.target.value) || 0 })}
            className="qb-input"
          />
        </Labeled>
        <Labeled label="Max attempts">
          <input
            type="number"
            min={1}
            value={body.maxAttempts ?? ""}
            placeholder="Unlimited"
            onChange={(e) =>
              commit({ ...body, maxAttempts: e.target.value ? Number(e.target.value) : undefined })
            }
            className="qb-input"
          />
        </Labeled>
        <Labeled label="Time limit (mins)">
          <input
            type="number"
            min={0}
            value={body.timeLimitMins ?? ""}
            placeholder="None"
            onChange={(e) =>
              commit({ ...body, timeLimitMins: e.target.value ? Number(e.target.value) : undefined })
            }
            className="qb-input"
          />
        </Labeled>
      </div>

      <div className="space-y-4">
        {body.questions.map((q, qi) => (
          <div key={q.id} className="rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-4">
            <div className="mb-3 flex items-center gap-2">
              <GripVertical className="h-4 w-4 text-on-surface-variant" />
              <span className="text-xs font-bold text-on-surface-variant">Q{qi + 1}</span>
              <select
                value={q.type}
                onChange={(e) => setType(qi, e.target.value as QuestionType)}
                className="qb-input ml-auto max-w-[160px] py-1.5 text-xs"
              >
                <option value="MCQ">Multiple choice</option>
                <option value="TRUE_FALSE">True / False</option>
                <option value="SHORT_ANSWER">Short answer</option>
              </select>
              {body.questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => commit({ ...body, questions: body.questions.filter((_, i) => i !== qi) })}
                  className="rounded-md p-1.5 text-error hover:bg-error-container/40"
                  aria-label="Delete question"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <textarea
              value={q.prompt}
              onChange={(e) => updateQuestion(qi, { prompt: e.target.value })}
              placeholder="Question prompt"
              rows={2}
              className="qb-input mb-3"
            />

            {q.type === "SHORT_ANSWER" ? (
              <Labeled label="Accepted answer (case-insensitive)">
                <input
                  value={q.correctText ?? ""}
                  onChange={(e) => updateQuestion(qi, { correctText: e.target.value })}
                  className="qb-input"
                  placeholder="e.g. useState"
                />
              </Labeled>
            ) : (
              <div className="space-y-2">
                {q.choices.map((c, ci) => (
                  <div key={ci} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q.id}`}
                      checked={q.correctIndex === ci}
                      onChange={() => updateQuestion(qi, { correctIndex: ci })}
                      aria-label={`Mark choice ${ci + 1} correct`}
                    />
                    <input
                      value={c}
                      onChange={(e) =>
                        updateQuestion(qi, {
                          choices: q.choices.map((x, i) => (i === ci ? e.target.value : x)),
                        })
                      }
                      placeholder={`Choice ${ci + 1}`}
                      className="qb-input flex-1"
                      disabled={q.type === "TRUE_FALSE"}
                    />
                    {q.type === "MCQ" && q.choices.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateQuestion(qi, {
                            choices: q.choices.filter((_, i) => i !== ci),
                            correctIndex: q.correctIndex >= ci ? Math.max(0, q.correctIndex - 1) : q.correctIndex,
                          })
                        }
                        className="rounded-md p-1.5 text-on-surface-variant hover:bg-surface-container"
                        aria-label="Remove choice"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {q.type === "MCQ" && (
                  <button
                    type="button"
                    onClick={() => updateQuestion(qi, { choices: [...q.choices, ""] })}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Add choice
                  </button>
                )}
              </div>
            )}

            <Labeled label="Explanation (shown after submit)" className="mt-3">
              <input
                value={q.explanation ?? ""}
                onChange={(e) => updateQuestion(qi, { explanation: e.target.value })}
                className="qb-input"
                placeholder="Why this answer is correct"
              />
            </Labeled>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => commit({ ...body, questions: [...body.questions, blankQuestion()] })}
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-2 text-sm font-bold text-primary hover:bg-primary/20"
      >
        <Plus className="h-4 w-4" /> Add question
      </button>

      <style>{`
        .qb-input {
          width: 100%;
          padding: 0.5rem 0.75rem;
          border-radius: 0.5rem;
          background: rgb(217 227 244 / 0.5);
          border: 1px solid transparent;
          font-size: 0.875rem;
          color: #121c28;
        }
        .qb-input:focus { outline: none; border-color: rgba(0,74,198,0.4); background: #fff; }
      `}</style>
    </div>
  );
}

function Labeled({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1 ${className ?? ""}`}>
      <span className="text-xs font-semibold text-on-surface-variant">{label}</span>
      {children}
    </label>
  );
}
