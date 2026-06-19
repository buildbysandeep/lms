import { NextResponse } from "next/server";
import { apiGet } from "@/lib/api";

type CourseResult = { id: string; title: string; status: string };
type CoursesResponse = { items: CourseResult[] };

export async function GET(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";
  if (q.length < 2) return NextResponse.json({ items: [] });
  try {
    const data = await apiGet<CoursesResponse>(
      `/api/teacher/courses?q=${encodeURIComponent(q)}&pageSize=6`,
    );
    return NextResponse.json({ items: data.items ?? [] });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
