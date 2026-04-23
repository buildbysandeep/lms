"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { replyAction } from "../actions";

export function ReplyForm({ threadId, courseId }: { threadId: string; courseId: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  return (
    <form
      ref={ref}
      action={(fd) =>
        start(async () => {
          const body = String(fd.get("body") ?? "").trim();
          if (!body) return;
          try {
            await replyAction(threadId, courseId, body);
            ref.current?.reset();
            toast.success("Reply posted");
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not reply");
          }
        })
      }
      className="surface-card p-4"
    >
      <textarea
        name="body"
        required
        rows={3}
        placeholder="Write your reply…"
        className="w-full rounded-xl border-none bg-surface-container-highest p-4 text-sm"
      />
      <div className="mt-3 flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="soul-gradient rounded-full px-6 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? "Posting…" : "Post reply"}
        </button>
      </div>
    </form>
  );
}
