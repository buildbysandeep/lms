import { apiGet } from "@/lib/api";
import { CurriculumBuilder } from "./builder";

export const dynamic = "force-dynamic";

type Curriculum = {
  course: { id: string; title: string; subtitle: string | null };
  modules: {
    id: string;
    title: string;
    order: number;
    durationMins: number;
    lessonCount: number;
    lessons: {
      id: string;
      title: string;
      description: string | null;
      order: number;
      durationMins: number;
      lessonType: "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";
      isPublished: boolean;
      isPreview?: boolean;
      videoUrl: string | null;
      resourceUrl?: string | null;
      resourceKey?: string | null;
      captionsUrl?: string | null;
      captionsKey?: string | null;
      videoStatus?:
        | "PENDING"
        | "UPLOADED"
        | "SCANNING"
        | "TRANSCODING"
        | "READY"
        | "INFECTED"
        | "FAILED"
        | null;
      videoPosterUrl?: string | null;
      videoHlsUrl?: string | null;
      videoAssetId?: string | null;
      hasVideo?: boolean;
      body?: unknown;
    }[];
  }[];
  stats: { totalModules: number; totalLessons: number; publishedLessons: number; readiness: number };
};

export default async function CurriculumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await apiGet<Curriculum>(`/api/teacher/courses/${id}/curriculum`);
  return <CurriculumBuilder courseId={id} initial={data} />;
}
