import type { Enrollment, Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound, badRequest } from "../../../lib/errors.js";
import { env } from "../../../env.js";
import { enrollFreeOrDevCourse } from "../../../lib/commerce.js";
import { startEasebuzzCheckout } from "../payments/easebuzz.checkout.js";

export type EnrollResult =
  | { kind: "enrolled"; enrollment: Enrollment }
  | { kind: "checkout"; paymentUrl: string };

export type CatalogFilters = {
  q?: string;
  categorySlugs?: string[];
  levels?: string[];
  priceMin?: number;
  priceMax?: number;
  sort?: "featured" | "newest" | "rating" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
};

export async function listCategories() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { courses: { where: { status: "PUBLISHED" } } } } },
  });
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    iconName: c.iconName,
    colorHex: c.colorHex,
    trending: c.trending,
    courseCount: c._count.courses,
  }));
}

export async function listCourses(filters: CatalogFilters, studentId?: string) {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 12, 1), 50);
  const page = Math.max(filters.page ?? 1, 1);

  const where: Prisma.CourseWhereInput = {
    status: "PUBLISHED",
  };
  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: "insensitive" } },
      { subtitle: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
    ];
  }
  if (filters.categorySlugs?.length) {
    where.category = { slug: { in: filters.categorySlugs } };
  }
  if (filters.levels?.length) {
    where.level = { in: filters.levels };
  }
  if (filters.priceMin != null || filters.priceMax != null) {
    where.priceCents = {};
    if (filters.priceMin != null) where.priceCents.gte = filters.priceMin * 100;
    if (filters.priceMax != null) where.priceCents.lte = filters.priceMax * 100;
  }

  let orderBy: Prisma.CourseOrderByWithRelationInput | Prisma.CourseOrderByWithRelationInput[] = [
    { isFeatured: "desc" },
    { avgRating: "desc" },
  ];
  if (filters.sort === "newest") orderBy = { publishedAt: "desc" };
  if (filters.sort === "rating") orderBy = { avgRating: "desc" };
  if (filters.sort === "price_asc") orderBy = { priceCents: "asc" };
  if (filters.sort === "price_desc") orderBy = { priceCents: "desc" };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        category: true,
        instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
      },
    }),
    prisma.course.count({ where }),
  ]);

  let wishlistSet = new Set<string>();
  let enrolledSet = new Set<string>();
  if (studentId) {
    const [wish, enrs] = await Promise.all([
      prisma.wishlistItem.findMany({ where: { studentId }, select: { courseId: true } }),
      prisma.enrollment.findMany({ where: { studentId }, select: { courseId: true } }),
    ]);
    wishlistSet = new Set(wish.map((w) => w.courseId));
    enrolledSet = new Set(enrs.map((e) => e.courseId));
  }

  return {
    items: courses.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle,
      thumbnailUrl: c.thumbnailUrl,
      priceCents: c.priceCents,
      level: c.level,
      totalHours: c.totalHours,
      totalStudents: c.totalStudents,
      avgRating: c.avgRating,
      totalReviews: c.totalReviews,
      isFeatured: c.isFeatured,
      isBestseller: c.isBestseller,
      category: c.category ? { name: c.category.name, slug: c.category.slug } : null,
      instructor: {
        name: c.instructor.user.name,
        avatarUrl: c.instructor.user.avatarUrl,
      },
      inWishlist: wishlistSet.has(c.id),
      isEnrolled: enrolledSet.has(c.id),
    })),
    page,
    pageSize,
    total,
    totalPages: Math.max(Math.ceil(total / pageSize), 1),
  };
}

export async function getCourseBySlug(slug: string, studentId?: string) {
  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      category: true,
      instructor: { include: { user: { select: { id: true, name: true, avatarUrl: true, bio: true } } } },
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } } },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { student: { include: { user: { select: { name: true, avatarUrl: true } } } } },
      },
    },
  });
  if (!course || course.status !== "PUBLISHED") throw notFound("Course not found");

  let inWishlist = false;
  let isEnrolled = false;
  if (studentId) {
    const [w, e] = await Promise.all([
      prisma.wishlistItem.findUnique({
        where: { studentId_courseId: { studentId, courseId: course.id } },
      }),
      prisma.enrollment.findUnique({
        where: { studentId_courseId: { studentId, courseId: course.id } },
      }),
    ]);
    inWishlist = !!w;
    isEnrolled = !!e;
  }

  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    thumbnailUrl: course.thumbnailUrl,
    priceCents: course.priceCents,
    level: course.level,
    language: course.language,
    totalHours: course.totalHours,
    totalStudents: course.totalStudents,
    totalModules: course.totalModules,
    avgRating: course.avgRating,
    totalReviews: course.totalReviews,
    isFeatured: course.isFeatured,
    isBestseller: course.isBestseller,
    publishedAt: course.publishedAt,
    category: course.category ? { name: course.category.name, slug: course.category.slug } : null,
    instructor: {
      id: course.instructor.id,
      name: course.instructor.user.name,
      avatarUrl: course.instructor.user.avatarUrl,
      bio: course.instructor.user.bio,
      headline: course.instructor.headline,
      rating: course.instructor.rating,
    },
    curriculum: course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      durationMins: m.durationMins,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        lessonType: l.lessonType,
        durationMins: l.durationMins,
        isPreview: l.isPreview,
      })),
    })),
    reviews: course.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      studentName: r.student.user.name,
      studentAvatar: r.student.user.avatarUrl,
    })),
    inWishlist,
    isEnrolled,
  };
}

export async function enroll(studentId: string, courseId: string): Promise<EnrollResult> {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.status !== "PUBLISHED") throw notFound("Course not available");

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) return { kind: "enrolled", enrollment: existing };

  if (course.priceCents === 0) {
    const enrollment = await enrollFreeOrDevCourse(studentId, courseId, { provider: "free" });
    return { kind: "enrolled", enrollment };
  }

  if (env.EASEBUZZ_MERCHANT_KEY && env.EASEBUZZ_SALT) {
    const { paymentUrl } = await startEasebuzzCheckout(studentId, courseId);
    return { kind: "checkout", paymentUrl };
  }

  if (env.NODE_ENV !== "production" && env.ALLOW_INSECURE_CHECKOUT) {
    const enrollment = await enrollFreeOrDevCourse(studentId, courseId, { provider: "dev_insecure" });
    return { kind: "enrolled", enrollment };
  }

  throw badRequest(
    "Paid enrollment requires Easebuzz. Set EASEBUZZ_MERCHANT_KEY and EASEBUZZ_SALT (or ALLOW_INSECURE_CHECKOUT=true in development only).",
    "PAYMENT_NOT_CONFIGURED",
  );
}
