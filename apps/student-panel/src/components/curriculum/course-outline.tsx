"use client";

import { CurriculumAccordion, LessonRow } from "@/components/curriculum/curriculum-accordion";
import type { LessonRowData } from "@/components/curriculum/lesson-row";

export type OutlineModule = {
  id: string;
  title: string;
  lessons: Array<{
    id: string;
    title: string;
    durationMins: number;
    lessonType: string;
    completed: boolean;
    percentWatched: number;
  }>;
};

export function CourseOutline({
  modules,
  currentLessonId,
  completedLessons,
  totalLessons,
}: {
  modules: OutlineModule[];
  currentLessonId: string;
  completedLessons: number;
  totalLessons: number;
}) {
  const accordionModules = modules.map((m) => ({
    id: m.id,
    title: m.title,
    durationMins: m.lessons.reduce((s, l) => s + l.durationMins, 0),
    lessons: m.lessons.map(
      (l): LessonRowData => ({
        id: l.id,
        title: l.title,
        lessonType: l.lessonType,
        durationMins: l.durationMins,
        completed: l.completed,
        percentWatched: l.percentWatched,
      }),
    ),
  }));

  return (
    <div className="surface-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-headline text-sm font-bold uppercase tracking-widest text-on-surface-variant">
          Course outline
        </h3>
        <span className="text-xs font-bold text-primary">
          {completedLessons}/{totalLessons}
        </span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
        <div
          className="soul-gradient h-full rounded-full transition-all"
          style={{
            width: `${totalLessons ? (completedLessons / totalLessons) * 100 : 0}%`,
          }}
        />
      </div>
      <div className="max-h-[min(560px,70vh)] overflow-auto scrollbar-thin pr-1">
        <CurriculumAccordion
          modules={accordionModules}
          currentLessonId={currentLessonId}
          renderLesson={(lesson, index) => (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              index={index}
              href={`/lesson/${lesson.id}`}
            />
          )}
        />
      </div>
    </div>
  );
}
