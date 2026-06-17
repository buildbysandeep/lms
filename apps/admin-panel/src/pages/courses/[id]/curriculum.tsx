import { useRouter } from "next/router";
import { CourseDetailShell } from "@/components/course-detail/shell";
import { CurriculumBuilder } from "@/components/curriculum/builder";

export default function CourseCurriculumPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";

  return (
    <CourseDetailShell>
      {id ? <CurriculumBuilder courseId={id} /> : null}
    </CourseDetailShell>
  );
}
