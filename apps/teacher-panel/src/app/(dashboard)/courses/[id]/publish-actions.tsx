"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Send, Rocket, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  deleteCourseAction,
  publishCourseAction,
  submitCourseForReviewAction,
} from "../actions";

export function CoursePublishActions({
  courseId,
  status,
}: {
  courseId: string;
  status: string;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();

  function handleSubmit() {
    if (!confirm("Submit this course for review?")) return;
    start(async () => {
      try {
        await submitCourseForReviewAction(courseId);
        toast.success("Submitted for review");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }
  function handlePublish() {
    if (!confirm("Publish this course now? Students will be able to enroll immediately.")) return;
    start(async () => {
      try {
        await publishCourseAction(courseId);
        toast.success("Course published");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }
  function handleDelete() {
    if (!confirm("Delete this course? This cannot be undone.")) return;
    start(async () => {
      try {
        await deleteCourseAction(courseId);
        toast.success("Course deleted");
        router.push("/courses");
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "DRAFT" && (
        <button
          onClick={handleSubmit}
          disabled={pending}
          className="flex items-center gap-2 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-4 py-2 text-sm font-bold text-on-surface hover:bg-surface-container"
        >
          <Send className="h-4 w-4" /> Submit for review
        </button>
      )}
      <button
        onClick={handlePublish}
        disabled={pending || status === "PUBLISHED"}
        className="soul-gradient flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-lg shadow-primary/20 disabled:opacity-60"
      >
        <Rocket className="h-4 w-4" />
        {status === "PUBLISHED" ? "Published" : "Publish"}
      </button>
      <button
        onClick={handleDelete}
        disabled={pending}
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-error-container/60 text-error hover:bg-error-container/30"
        title="Delete course"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
