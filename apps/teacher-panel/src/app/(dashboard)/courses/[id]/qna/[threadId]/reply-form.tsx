"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { markAnsweredAction, replyToThreadAction } from "../actions";

export function ReplyForm({
  threadId,
  courseId,
  threadStatus,
}: {
  threadId: string;
  courseId: string;
  threadStatus: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [body, setBody] = useState("");

  function submit() {
    if (!body.trim()) {
      toast.error("Write a reply first.");
      return;
    }
    start(async () => {
      try {
        await replyToThreadAction(threadId, courseId, body.trim());
        setBody("");
        toast.success("Reply posted");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function markAnswered() {
    start(async () => {
      try {
        await markAnsweredAction(threadId, courseId);
        toast.success("Marked as answered");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <div className="surface-card p-6">
      <h3 className="font-headline text-lg font-bold">Reply as instructor</h3>
      <textarea
        className="mt-3 min-h-[140px] w-full rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm focus:ring-2 focus:ring-primary/40"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write a helpful reply…"
      />
      <div className="mt-3 flex items-center gap-2">
        {threadStatus !== "ANSWERED" && (
          <button
            onClick={markAnswered}
            disabled={pending}
            className="flex items-center gap-1 rounded-xl bg-secondary/10 px-4 py-2 text-sm font-bold text-secondary hover:bg-secondary/20"
          >
            <CheckCircle2 className="h-4 w-4" /> Mark answered
          </button>
        )}
        <button
          onClick={submit}
          disabled={pending}
          className="soul-gradient ml-auto flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white shadow-lg shadow-primary/20"
        >
          <Send className="h-4 w-4" /> {pending ? "Posting…" : "Post reply"}
        </button>
      </div>
    </div>
  );
}
