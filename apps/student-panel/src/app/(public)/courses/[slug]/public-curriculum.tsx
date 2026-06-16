"use client";

import { useState } from "react";
import { CurriculumAccordion, LessonRow } from "@/components/curriculum/curriculum-accordion";
import type { LessonRowData } from "@/components/curriculum/lesson-row";
import { PreviewDrawer, type PreviewLesson } from "./preview-player";

export type PublicCurriculumModule = {
  id: string;
  title: string;
  durationMins: number;
  lessons: Array<{
    id: string;
    title: string;
    lessonType: string;
    durationMins: number;
    isPreview: boolean;
    previewHlsUrl?: string | null;
    previewVideoUrl?: string | null;
    previewPosterUrl?: string | null;
    previewDescription?: string | null;
    previewBody?: string | null;
    previewInstructions?: string | null;
  }>;
};

export function PublicCurriculum({ modules }: { modules: PublicCurriculumModule[] }) {
  const [previewLesson, setPreviewLesson] = useState<PreviewLesson | null>(null);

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
        isPreview: l.isPreview,
      }),
    ),
  }));

  const lessonById = new Map(
    modules.flatMap((m) => m.lessons.map((l) => [l.id, l] as const)),
  );

  function openPreview(id: string) {
    const l = lessonById.get(id);
    if (!l?.isPreview) return;
    setPreviewLesson({
      id: l.id,
      title: l.title,
      lessonType: l.lessonType,
      previewHlsUrl: l.previewHlsUrl,
      previewVideoUrl: l.previewVideoUrl,
      previewPosterUrl: l.previewPosterUrl,
      previewDescription: l.previewDescription,
      previewBody: l.previewBody,
      previewInstructions: l.previewInstructions,
    });
  }

  return (
    <>
      <CurriculumAccordion
        modules={accordionModules}
        defaultOpenAll={modules.length <= 2}
        renderLesson={(lesson, index) => {
          const full = lessonById.get(lesson.id);
          const isPreview = Boolean(full?.isPreview);
          return (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              index={index}
              locked={!isPreview}
              onClick={isPreview ? () => openPreview(lesson.id) : undefined}
            />
          );
        }}
      />
      <PreviewDrawer lesson={previewLesson} onClose={() => setPreviewLesson(null)} />
    </>
  );
}
