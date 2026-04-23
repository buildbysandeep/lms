"use client";

import { useState, useTransition } from "react";
import { ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { voteAction } from "../actions";

export function VoteButton({
  threadId,
  courseId,
  votes: initialVotes,
  voted: initialVoted,
}: {
  threadId: string;
  courseId: string;
  votes: number;
  voted: boolean;
}) {
  const [votes, setVotes] = useState(initialVotes);
  const [voted, setVoted] = useState(initialVoted);
  const [pending, start] = useTransition();

  return (
    <button
      onClick={() =>
        start(async () => {
          try {
            const res = await voteAction(threadId, courseId);
            setVoted(res.voted);
            setVotes((v) => v + (res.voted ? 1 : -1));
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Vote failed");
          }
        })
      }
      disabled={pending}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
        voted
          ? "bg-primary/10 text-primary"
          : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
      }`}
    >
      <ThumbsUp className="h-3.5 w-3.5" /> {votes}
    </button>
  );
}
