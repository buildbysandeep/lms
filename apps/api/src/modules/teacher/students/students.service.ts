import dayjs from "dayjs";
import { prisma } from "../../../lib/prisma.js";
import { assertCourseOwnership } from "../shared/course-access.service.js";

type Band = "accelerated" | "on-track" | "struggling" | "completed" | "not-started";

function bandFor(progress: number): Band {
  if (progress >= 100) return "completed";
  if (progress === 0) return "not-started";
  if (progress >= 80) return "accelerated";
  if (progress >= 40) return "on-track";
  return "struggling";
}

export interface StudentsFilter {
  q?: string;
  band?: Band;
  sortBy?: "lastActive" | "progress" | "name";
  page?: number;
  pageSize?: number;
}

export async function listStudents(
  courseId: string,
  teacherProfileId: string | null,
  filter: StudentsFilter,
) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(Math.max(filter.pageSize ?? 20, 1), 100);

  const where: Record<string, unknown> = { courseId };
  if (filter.q) {
    where.student = {
      user: {
        OR: [
          { name: { contains: filter.q, mode: "insensitive" } },
          { email: { contains: filter.q, mode: "insensitive" } },
        ],
      },
    };
  }

  const orderBy: Record<string, "asc" | "desc"> =
    filter.sortBy === "progress"
      ? { progressPercent: "desc" }
      : filter.sortBy === "name"
        ? { createdAt: "asc" }
        : { lastAccessedAt: "desc" };

  const [rows, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        student: {
          include: { user: { select: { name: true, email: true, avatarUrl: true } } },
        },
      },
    }),
    prisma.enrollment.count({ where }),
  ]);

  const items = rows
    .filter((e) => {
      if (!filter.band) return true;
      return bandFor(e.progressPercent) === filter.band;
    })
    .map((e) => ({
      enrollmentId: e.id,
      studentId: e.studentId,
      name: e.student.user.name,
      email: e.student.user.email,
      avatarUrl: e.student.user.avatarUrl,
      progress: e.progressPercent,
      status: e.status,
      band: bandFor(e.progressPercent),
      lastActive: e.lastAccessedAt,
      enrolledAt: e.createdAt,
    }));

  return { items, total, page, pageSize };
}

export async function courseStudentStats(courseId: string, teacherProfileId: string | null) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const enrollments = await prisma.enrollment.findMany({
    where: { courseId },
    select: { progressPercent: true, lastAccessedAt: true, createdAt: true },
  });
  const learners = enrollments.length;
  const avgProgress = learners
    ? Math.round(enrollments.reduce((a, e) => a + e.progressPercent, 0) / learners)
    : 0;

  const yesterday = dayjs().subtract(1, "day").toDate();
  const sevenDaysAgo = dayjs().subtract(7, "day").toDate();
  const activeToday = enrollments.filter(
    (e) => e.lastAccessedAt && e.lastAccessedAt >= yesterday,
  ).length;
  const inactive7 = enrollments.filter(
    (e) => !e.lastAccessedAt || e.lastAccessedAt < sevenDaysAgo,
  ).length;

  const bandCount: Record<Band, number> = {
    accelerated: 0,
    "on-track": 0,
    struggling: 0,
    completed: 0,
    "not-started": 0,
  };
  for (const e of enrollments) bandCount[bandFor(e.progressPercent)]++;

  return {
    learners,
    avgProgress,
    activeToday,
    inactive7,
    bandCount,
  };
}
