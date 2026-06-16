"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { enrollAction } from "./actions";

export function EnrollButton({ courseId }: { courseId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() =>
        start(async () => {
          try {
            await enrollAction(courseId);
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not enroll");
          }
        })
      }
      disabled={pending}
      className="soul-gradient mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-headline font-bold text-white disabled:opacity-60"
    >
      {pending ? (
        <>
          <Spinner /> Enrolling…
        </>
      ) : (
        <>
          Enroll now <ArrowRight className="h-4 w-4" />
        </>
      )}
    </button>
  );
}
