"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { createThreadAction } from "./actions";

const TITLE_MIN = 5;
const BODY_MIN = 50;
const BODY_MAX = 5000;

export function NewThreadDialog({ courseId }: { courseId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [bodyLen, setBodyLen] = useState(0);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="soul-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
      >
        <Plus className="h-4 w-4" /> Ask a question
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="ghost-border w-full max-w-xl rounded-3xl bg-surface-container-lowest p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline text-xl font-extrabold">Ask a question</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-5 w-5 text-on-surface-variant" />
              </button>
            </div>
            <form
              action={(fd) =>
                start(async () => {
                  try {
                    fd.set("courseId", courseId);
                    await createThreadAction(fd);
                  } catch (e) {
                    if (e instanceof Error && e.message.includes("NEXT_REDIRECT")) return;
                    toast.error(e instanceof Error ? e.message : "Unable to post");
                  }
                })
              }
              className="space-y-4"
            >
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-on-surface">Title</span>
                <input
                  name="title"
                  required
                  minLength={TITLE_MIN}
                  maxLength={200}
                  placeholder="Summarize your question in one line"
                  className="w-full rounded-xl border-none bg-surface-container-highest py-3 px-4 text-sm"
                />
                <span className="text-xs text-on-surface-variant">At least {TITLE_MIN} characters</span>
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-on-surface">Module or topic</span>
                <input
                  name="moduleHint"
                  maxLength={120}
                  placeholder="e.g. Module 2 — Authentication (optional)"
                  className="w-full rounded-xl border-none bg-surface-container-highest py-3 px-4 text-sm"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-on-surface">Details</span>
                <textarea
                  name="body"
                  required
                  minLength={BODY_MIN}
                  maxLength={BODY_MAX}
                  rows={8}
                  placeholder="Share context, what you tried, and where you're stuck so others can help…"
                  onChange={(e) => setBodyLen(e.target.value.length)}
                  className="w-full rounded-xl border-none bg-surface-container-highest p-4 text-sm"
                />
                <span
                  className={`text-xs ${
                    bodyLen > 0 && bodyLen < BODY_MIN
                      ? "font-semibold text-amber-700"
                      : "text-on-surface-variant"
                  }`}
                >
                  {bodyLen}/{BODY_MAX} · minimum {BODY_MIN} characters
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="soul-gradient rounded-full px-6 py-2 text-sm font-bold text-white disabled:opacity-60"
                >
                  {pending ? "Posting…" : "Post question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
