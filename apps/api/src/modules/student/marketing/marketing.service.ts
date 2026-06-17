import { prisma } from "../../../lib/prisma.js";
import { ensureTeacherSlug } from "../../../lib/teacher-slug.js";

export async function getMarketingHome() {
  const [courseCount, studentCount, categories, featured, testimonials, instructors] = await Promise.all([
    prisma.course.count({ where: { status: "PUBLISHED" } }),
    prisma.user.count({ where: { kind: "STUDENT" } }),
    prisma.category.findMany({
      take: 6,
      include: { _count: { select: { courses: { where: { status: "PUBLISHED" } } } } },
    }),
    prisma.course.findMany({
      where: { status: "PUBLISHED", isFeatured: true },
      include: {
        instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
        category: true,
      },
      take: 6,
    }),
    prisma.review.findMany({
      where: { comment: { not: null }, rating: { gte: 4 } },
      orderBy: { helpfulCount: "desc" },
      take: 3,
      include: {
        student: { include: { user: { select: { name: true, avatarUrl: true } } } },
        course: { select: { title: true } },
      },
    }),
    prisma.teacherProfile.findMany({
      where: { verificationStatus: "VERIFIED" },
      orderBy: { totalEarningsCents: "desc" },
      take: 4,
      include: {
        user: { select: { name: true, avatarUrl: true } },
        _count: { select: { courses: { where: { status: "PUBLISHED" } } } },
      },
    }),
  ]);

  return {
    stats: {
      trustedBy: studentCount,
      courseCount,
      averageRating: 4.9,
      expertCount: instructors.length > 0 ? 500 : 0,
    },
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      iconName: c.iconName,
      trending: c.trending,
      courseCount: c._count.courses,
    })),
    featured: featured.map((course) => ({
      id: course.id,
      slug: course.slug,
      title: course.title,
      subtitle: course.subtitle,
      thumbnailUrl: course.thumbnailUrl,
      priceCents: course.priceCents,
      avgRating: course.avgRating,
      totalStudents: course.totalStudents,
      totalHours: course.totalHours,
      level: course.level,
      isBestseller: course.isBestseller,
      category: course.category ? { name: course.category.name, slug: course.category.slug } : null,
      instructor: {
        name: course.instructor.user.name,
        avatarUrl: course.instructor.user.avatarUrl,
      },
    })),
    testimonials: testimonials.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      courseTitle: r.course.title,
      studentName: r.student.user.name,
      studentAvatar: r.student.user.avatarUrl,
    })),
    instructors: await Promise.all(
      instructors.map(async (t) => ({
        id: t.id,
        slug: t.slug ?? (await ensureTeacherSlug(t.id, t.user.name)),
        name: t.user.name,
        avatarUrl: t.user.avatarUrl,
        headline: t.headline,
        courseCount: t._count.courses,
        rating: t.rating,
      })),
    ),
  };
}
