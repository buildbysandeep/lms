"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { createThreadAction } from "./actions";

export function NewThreadDialog({ courseId }: { courseId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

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
              <button onClick={() => setOpen(false)}>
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
              className="space-y-3"
            >
              <input
                name="title"
                required
                placeholder="What's your question?"
                className="w-full rounded-xl border-none bg-surface-container-highest py-3 px-4 text-sm"
              />
              <input
                name="moduleHint"
                placeholder="Module or topic (optional)"
                className="w-full rounded-xl border-none bg-surface-container-highest py-3 px-4 text-sm"
              />
              <textarea
                name="body"
                required
                rows={5}
                placeholder="Share the details of your question so others can help…"
                className="w-full rounded-xl border-none bg-surface-container-highest p-4 text-sm"
              />
              <div className="flex items-center justify-end gap-2">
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
