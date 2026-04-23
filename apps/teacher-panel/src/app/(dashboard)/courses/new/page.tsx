import { apiGet } from "@/lib/api";
import { CreateCourseForm } from "./create-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type Category = { id: string; name: string };

export const dynamic = "force-dynamic";

export default async function NewCoursePage() {
  const { items } = await apiGet<{ items: Category[] }>("/api/teacher/meta/categories");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to courses
      </Link>

      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Step 1 · Basics
        </p>
        <h1 className="mt-1 font-headline text-3xl font-extrabold">Start a new course</h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          Give your course a compelling title, a crisp subtitle, and a thumbnail to get started.
        </p>
      </header>

      <CreateCourseForm categories={items} />
    </div>
  );
}
