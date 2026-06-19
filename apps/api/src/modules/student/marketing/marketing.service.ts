import { prisma } from "../../../lib/prisma.js";
import { ensureTeacherSlug } from "../../../lib/teacher-slug.js";
import {
  publicProfileInstructorWhere,
  publishedCourseFromListedInstructorWhere,
} from "../../../lib/public-teacher.js";

function mapFeaturedCourse(course: {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  thumbnailUrl: string | null;
  priceCents: number;
  avgRating: number;
  totalStudents: number;
  totalHours: number;
  level: string;
  isBestseller: boolean;
  category: { name: string; slug: string } | null;
  instructor: { user: { name: string; avatarUrl: string | null } };
}) {
  return {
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
  };
}

export async function getMarketingHome() {
  const [
    courseCount,
    studentCount,
    categories,
    heroRow,
    spotlightInstructors,
    spotlightReviews,
    autoFeatured,
    autoTestimonials,
    autoInstructors,
  ] = await Promise.all([
    prisma.course.count({ where: publishedCourseFromListedInstructorWhere }),
    prisma.user.count({ where: { kind: "STUDENT" } }),
    prisma.category.findMany({
      take: 6,
      include: {
        _count: { select: { courses: { where: publishedCourseFromListedInstructorWhere } } },
      },
    }),
    prisma.homepageHeroCourse.findFirst({
      include: {
        course: {
          include: {
            category: true,
            instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
          },
        },
      },
    }),
    prisma.homepageInstructorSpotlight.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        teacher: {
          include: {
            user: { select: { name: true, avatarUrl: true } },
            _count: { select: { courses: { where: publishedCourseFromListedInstructorWhere } } },
          },
        },
      },
    }),
    prisma.homepageReviewSpotlight.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        review: {
          include: {
            student: { include: { user: { select: { name: true, avatarUrl: true } } } },
            course: { select: { title: true } },
          },
        },
      },
    }),
    prisma.course.findMany({
      where: { ...publishedCourseFromListedInstructorWhere, isFeatured: true },
      include: {
        instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
        category: true,
      },
      take: 6,
    }),
    prisma.review.findMany({
      where: { status: "APPROVED", comment: { not: null }, rating: { gte: 4 } },
      orderBy: { helpfulCount: "desc" },
      take: 3,
      include: {
        student: { include: { user: { select: { name: true, avatarUrl: true } } } },
        course: { select: { title: true } },
      },
    }),
    prisma.teacherProfile.findMany({
      where: { verificationStatus: "VERIFIED", ...publicProfileInstructorWhere },
      orderBy: { totalEarningsCents: "desc" },
      take: 4,
      include: {
        user: { select: { name: true, avatarUrl: true } },
        _count: { select: { courses: { where: publishedCourseFromListedInstructorWhere } } },
      },
    }),
  ]);

  const instructorsSource =
    spotlightInstructors.length > 0 ? spotlightInstructors.map((row) => row.teacher) : autoInstructors;

  const testimonialsSource =
    spotlightReviews.length > 0
      ? spotlightReviews.map((row) => row.review)
      : autoTestimonials;

  const heroCourse =
    heroRow?.course && heroRow.course.status === "PUBLISHED"
      ? mapFeaturedCourse(heroRow.course)
      : null;

  return {
    stats: {
      trustedBy: studentCount,
      courseCount,
      averageRating: 4.9,
      expertCount: instructorsSource.length > 0 ? 500 : 0,
    },
    heroCourse,
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      iconName: c.iconName,
      trending: c.trending,
      courseCount: c._count.courses,
    })),
    featured: autoFeatured.map(mapFeaturedCourse),
    testimonials: testimonialsSource.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      courseTitle: r.course.title,
      studentName: r.student.user.name,
      studentAvatar: r.student.user.avatarUrl,
    })),
    instructors: await Promise.all(
      instructorsSource.map(async (t) => ({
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
