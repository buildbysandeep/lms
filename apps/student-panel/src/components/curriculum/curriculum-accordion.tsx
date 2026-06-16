"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Clock } from "lucide-react";
import { formatMinutes } from "@/lib/format";
import { LessonRow, type LessonRowData } from "./lesson-row";

export type CurriculumModule = {
  id: string;
  title: string;
  durationMins: number;
  lessons: LessonRowData[];
};

function moduleProgress(lessons: LessonRowData[]) {
  const done = lessons.filter((l) => l.completed || l.completedAt).length;
  return { done, total: lessons.length };
}

function defaultOpenModuleId(modules: CurriculumModule[], currentLessonId?: string) {
  if (currentLessonId) {
    const mod = modules.find((m) => m.lessons.some((l) => l.id === currentLessonId));
    if (mod) return mod.id;
  }
  const incomplete = modules.find((m) =>
    m.lessons.some((l) => !l.completed && !l.completedAt && l.isPublished !== false),
  );
  return incomplete?.id ?? modules[0]?.id ?? null;
}

export function CurriculumAccordion({
  modules,
  currentLessonId,
  defaultOpenAll = false,
  renderLesson,
}: {
  modules: CurriculumModule[];
  currentLessonId?: string;
  /** Public catalog: expand first module by default */
  defaultOpenAll?: boolean;
  renderLesson: (lesson: LessonRowData, index: number, moduleIndex: number) => ReactNode;
}) {
  const initialOpen = useMemo(() => {
    if (defaultOpenAll) return new Set(modules.map((m) => m.id));
    const id = defaultOpenModuleId(modules, currentLessonId);
    return id ? new Set([id]) : new Set<string>();
  }, [modules, currentLessonId, defaultOpenAll]);

  const [openIds, setOpenIds] = useState<Set<string>>(initialOpen);

  function toggle(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      {modules.map((module, moduleIndex) => {
        const open = openIds.has(module.id);
        const progress = moduleProgress(module.lessons);
        const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

        return (
          <div
            key={module.id}
            className="overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-sm"
          >
            <button
              type="button"
              onClick={() => toggle(module.id)}
              className="flex w-full items-center gap-4 px-4 py-4 text-left transition hover:bg-surface-container-low sm:px-5"
              aria-expanded={open}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-headline text-sm font-extrabold text-primary">
                {moduleIndex + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-headline text-base font-extrabold text-on-surface">{module.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
                  <span>
                    {progress.total} lesson{progress.total === 1 ? "" : "s"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatMinutes(module.durationMins)}
                  </span>
                  {progress.total > 0 && progress.done > 0 && (
                    <span className="font-semibold text-emerald-700">
                      {progress.done}/{progress.total} complete
                    </span>
                  )}
                </div>
                {progress.total > 0 && (
                  <div className="mt-2 h-1 max-w-xs overflow-hidden rounded-full bg-outline-variant/25">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-on-surface-variant transition-transform duration-200 ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>

            {open && (
              <div className="space-y-2 border-t border-outline-variant/30 bg-surface-container-lowest/80 px-3 py-3 sm:px-4">
                {module.lessons.map((lesson, lessonIndex) =>
                  renderLesson(
                    {
                      ...lesson,
                      isCurrent: lesson.id === currentLessonId,
                    },
                    lessonIndex,
                    moduleIndex,
                  ),
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export { LessonRow };
