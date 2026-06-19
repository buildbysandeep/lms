import { apiGet } from "@/lib/api";
import { DetailsForm } from "./details-form";

export const dynamic = "force-dynamic";

type Course = {
  id: string;
  title: string;
  subtitle: string | null;
  tagLine: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  priceCents: number;
  categoryId: string | null;
  learningOutcomes: string[];
};

type Category = { id: string; name: string };

export default async function CourseDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [course, categories] = await Promise.all([
    apiGet<Course>(`/api/teacher/courses/${id}`),
    apiGet<{ items: Category[] }>("/api/teacher/meta/categories"),
  ]);

  return <DetailsForm course={course} categories={categories.items} />;
}
