"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Send } from "lucide-react";
import { api } from "@/lib/api";

export function ReplyForm({
  threadId,
  courseId,
  threadStatus,
}: {
  threadId: string;
  courseId: string;
  threadStatus: string;
}) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-course-qna", courseId] });
    queryClient.invalidateQueries({ queryKey: ["admin-course-qna-thread", courseId, threadId] });
  };

  const reply = useMutation({
    mutationFn: async () =>
      api.post(`/admin/courses/${courseId}/qna/threads/${threadId}/reply`, { body: body.trim() }),
    onSuccess: () => {
      setBody("");
      toast.success("Reply posted");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const markAnswered = useMutation({
    mutationFn: async () =>
      api.post(`/admin/courses/${courseId}/qna/threads/${threadId}/mark-answered`),
    onSuccess: () => {
      toast.success("Marked as answered");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const pending = reply.isPending || markAnswered.isPending;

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
            onClick={() => markAnswered.mutate()}
            disabled={pending}
            className="flex items-center gap-1 rounded-xl bg-secondary/10 px-4 py-2 text-sm font-bold text-secondary hover:bg-secondary/20"
          >
            <CheckCircle2 className="h-4 w-4" /> Mark answered
          </button>
        )}
        <button
          onClick={() => {
            if (!body.trim()) {
              toast.error("Write a reply first.");
              return;
            }
            reply.mutate();
          }}
          disabled={pending}
          className="soul-gradient ml-auto flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white shadow-lg shadow-primary/20"
        >
          <Send className="h-4 w-4" /> {pending ? "Posting…" : "Post reply"}
        </button>
      </div>
    </div>
  );
}
