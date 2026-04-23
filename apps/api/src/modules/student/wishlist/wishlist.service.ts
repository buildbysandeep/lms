import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";

export async function list(studentId: string) {
  const items = await prisma.wishlistItem.findMany({
    where: { studentId },
    orderBy: { addedAt: "desc" },
    include: {
      course: {
        include: {
          category: true,
          instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
        },
      },
    },
  });
  return {
    items: items.map((w) => ({
      id: w.id,
      courseId: w.courseId,
      addedAt: w.addedAt,
      course: {
        id: w.course.id,
        slug: w.course.slug,
        title: w.course.title,
        subtitle: w.course.subtitle,
        thumbnailUrl: w.course.thumbnailUrl,
        priceCents: w.course.priceCents,
        avgRating: w.course.avgRating,
        totalStudents: w.course.totalStudents,
        totalHours: w.course.totalHours,
        level: w.course.level,
        category: w.course.category ? w.course.category.name : null,
        instructor: {
          name: w.course.instructor.user.name,
          avatarUrl: w.course.instructor.user.avatarUrl,
        },
      },
    })),
  };
}

export async function add(studentId: string, courseId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw notFound("Course not found");
  const existing = await prisma.wishlistItem.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) return existing;
  return prisma.wishlistItem.create({ data: { studentId, courseId } });
}

export async function remove(studentId: string, courseId: string) {
  await prisma.wishlistItem.deleteMany({ where: { studentId, courseId } });
}
