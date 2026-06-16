import Link from "next/link";
import { apiGet } from "@/lib/api";
import { LessonPlayer } from "./lesson-player";
import type { QuizState } from "@/components/lesson/quiz-runner";

export const dynamic = "force-dynamic";

type LessonData = {
  lesson: {
    id: string;
    title: string;
    description: string | null;
    videoUrl: string | null;
    hlsUrl: string | null;
    videoPosterUrl: string | null;
    videoStatus: string | null;
    resourceUrl: string | null;
    resources?: Array<{
      id: string;
      name: string;
      contentType: string | null;
      previewUrl: string | null;
      downloadUrl: string | null;
      isImage: boolean;
      isPdf: boolean;
    }>;
    assignment?: { instructions?: string; allowedTypes?: string; dueDate?: string } | null;
    submission?: {
      id: string;
      fileName: string;
      contentType: string;
      sizeBytes: number;
      submittedAt: string;
      previewUrl: string;
      downloadUrl: string;
    } | null;
    captionsUrl: string | null;
    durationMins: number;
    lessonType: string;
    body: unknown;
    quizState?: QuizState | null;
  };
  progress: { percentWatched: number; lastPositionSec: number; completedAt: string | null } | null;
  module: { id: string; title: string };
  course: {
    id: string;
    slug: string;
    title: string;
    thumbnailUrl: string | null;
    instructor: { name: string; avatarUrl: string | null };
  };
  outline: Array<{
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
  }>;
  prev: { id: string; title: string; moduleTitle: string } | null;
  next: { id: string; title: string; moduleTitle: string } | null;
};

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await apiGet<LessonData>(`/api/student/lessons/${id}`);

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
        <Link href={`/learn/${data.course.id}`} className="hover:text-primary">
          {data.course.title}
        </Link>
        <span>›</span>
        <span>{data.module.title}</span>
      </nav>

      <LessonPlayer
        lesson={data.lesson}
        outline={data.outline}
        progress={data.progress}
        prev={data.prev}
        next={data.next}
        courseId={data.course.id}
      />
    </div>
  );
}
