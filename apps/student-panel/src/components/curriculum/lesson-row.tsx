"use client";

import Link from "next/link";
import { CheckCircle2, ChevronRight, Lock, PlayCircle, Sparkles } from "lucide-react";
import { formatMinutes } from "@/lib/format";
import { LESSON_TYPE_META, normalizeLessonType } from "./lesson-type-utils";

export type LessonRowData = {
  id: string;
  title: string;
  lessonType: string;
  durationMins: number;
  completed?: boolean;
  completedAt?: string | null;
  isPublished?: boolean;
  percentWatched?: number;
  isPreview?: boolean;
  isCurrent?: boolean;
};

export function LessonRow({
  lesson,
  index,
  href,
  onClick,
  locked,
}: {
  lesson: LessonRowData;
  index: number;
  href?: string;
  onClick?: () => void;
  /** Public catalog: non-preview lessons are locked */
  locked?: boolean;
}) {
  const type = normalizeLessonType(lesson.lessonType);
  const meta = LESSON_TYPE_META[type];
  const Icon = meta.Icon;
  const done = Boolean(lesson.completed || lesson.completedAt);
  const inProgress =
    !done && (lesson.percentWatched ?? 0) > 0 && (lesson.percentWatched ?? 0) < 100;
  const unpublished = lesson.isPublished === false;
  const isInteractive = Boolean(href || onClick) && !locked && !unpublished;

  const inner = (
    <>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
          lesson.isCurrent
            ? "bg-primary text-white"
            : done
              ? "bg-emerald-500/15 text-emerald-700"
              : `${meta.bg} ${meta.accent}`
        }`}
      >
        {done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={`truncate text-sm font-semibold ${
              lesson.isCurrent ? "text-primary" : "text-on-surface"
            }`}
          >
            {lesson.title}
          </p>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${meta.bg} ${meta.accent}`}
          >
            <Icon className="h-3 w-3" />
            {meta.label}
          </span>
          {lesson.isPreview && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              <Sparkles className="h-3 w-3" /> Free preview
            </span>
          )}
        </div>
        {inProgress && (
          <div className="mt-1.5 h-1 w-full max-w-[140px] overflow-hidden rounded-full bg-outline-variant/30">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${lesson.percentWatched}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span className="text-xs font-medium tabular-nums text-on-surface-variant">
          {formatMinutes(lesson.durationMins)}
        </span>
        {locked ? (
          <Lock className="h-4 w-4 text-on-surface-variant/50" />
        ) : lesson.isPreview && onClick ? (
          <PlayCircle className="h-4 w-4 text-emerald-600" />
        ) : isInteractive ? (
          <ChevronRight className="h-4 w-4 text-on-surface-variant/60" />
        ) : null}
      </div>
    </>
  );

  const className = `group flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
    lesson.isCurrent
      ? "border-primary/40 bg-primary/5 shadow-sm"
      : locked || unpublished
        ? "border-outline-variant/30 bg-surface-container-lowest/50 opacity-70"
        : "border-outline-variant/35 bg-surface-container-lowest hover:border-primary/30 hover:bg-surface-container-low hover:shadow-sm"
  } ${isInteractive || onClick ? "cursor-pointer" : ""}`;

  if (href && isInteractive) {
    return (
      <Link href={href} className={className}>
        {inner}
      </Link>
    );
  }

  if (onClick && !locked) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {inner}
      </button>
    );
  }

  return <div className={className}>{inner}</div>;
}
