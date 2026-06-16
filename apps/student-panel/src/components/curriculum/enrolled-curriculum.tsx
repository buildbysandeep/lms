"use client";

import { CurriculumAccordion, LessonRow } from "@/components/curriculum/curriculum-accordion";
import type { LessonRowData } from "@/components/curriculum/lesson-row";

export type EnrolledCurriculumModule = {
  id: string;
  title: string;
  durationMins: number;
  lessons: Array<{
    id: string;
    title: string;
    lessonType: string;
    durationMins: number;
    isPublished: boolean;
    percentWatched: number;
    completedAt: string | null;
  }>;
};

export function EnrolledCurriculum({ modules }: { modules: EnrolledCurriculumModule[] }) {
  const accordionModules = modules.map((m) => ({
    id: m.id,
    title: m.title,
    durationMins: m.durationMins,
    lessons: m.lessons.map(
      (l): LessonRowData => ({
        id: l.id,
        title: l.title,
        lessonType: l.lessonType,
        durationMins: l.durationMins,
        isPublished: l.isPublished,
        percentWatched: l.percentWatched,
        completedAt: l.completedAt,
      }),
    ),
  }));

  return (
    <CurriculumAccordion
      modules={accordionModules}
      renderLesson={(lesson, index) => (
        <LessonRow
          key={lesson.id}
          lesson={lesson}
          index={index}
          href={lesson.isPublished !== false ? `/lesson/${lesson.id}` : undefined}
        />
      )}
    />
  );
}
