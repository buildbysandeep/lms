import { prisma } from "../../../lib/prisma.js";
import { badRequest } from "../../../lib/errors.js";
import {
  publicProfileInstructorWhere,
  publishedCourseFromListedInstructorWhere,
} from "../../../lib/public-teacher.js";
import { ensureTeacherSlug } from "../../../lib/teacher-slug.js";

function mapHeroCourse(course: {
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

export async function getHomepageCms() {
  const [heroRow, instructorRows, reviewRows] = await Promise.all([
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
            user: { select: { name: true, avatarUrl: true, email: true } },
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
            course: { select: { id: true, title: true } },
          },
        },
      },
    }),
  ]);

  return {
    heroCourse: heroRow?.course ? mapHeroCourse(heroRow.course) : null,
    heroCourseId: heroRow?.courseId ?? null,
    instructors: await Promise.all(
      instructorRows.map(async (row) => ({
        id: row.teacherProfileId,
        sortOrder: row.sortOrder,
        slug: row.teacher.slug ?? (await ensureTeacherSlug(row.teacher.id, row.teacher.user.name)),
        name: row.teacher.user.name,
        email: row.teacher.user.email,
        avatarUrl: row.teacher.user.avatarUrl,
        headline: row.teacher.headline,
        rating: row.teacher.rating,
        courseCount: row.teacher._count.courses,
        verificationStatus: row.teacher.verificationStatus,
      })),
    ),
    reviews: reviewRows.map((row) => ({
      id: row.reviewId,
      sortOrder: row.sortOrder,
      rating: row.review.rating,
      comment: row.review.comment,
      status: row.review.status,
      courseId: row.review.courseId,
      courseTitle: row.review.course.title,
      studentName: row.review.student.user.name,
      studentAvatar: row.review.student.user.avatarUrl,
    })),
  };
}

export async function updateHomepageCms(input: {
  heroCourseId: string | null;
  instructorIds: string[];
  reviewIds: string[];
}) {
  if (input.instructorIds.length > 4) {
    throw badRequest("At most 4 instructors can be featured on the homepage");
  }
  if (input.reviewIds.length > 3) {
    throw badRequest("At most 3 reviews can be featured on the homepage");
  }

  if (input.heroCourseId) {
    const hero = await prisma.course.findFirst({
      where: { id: input.heroCourseId, ...publishedCourseFromListedInstructorWhere },
    });
    if (!hero) throw badRequest("Hero course must be published and from a listed instructor");
  }

  if (input.instructorIds.length > 0) {
    const teachers = await prisma.teacherProfile.findMany({
      where: {
        id: { in: input.instructorIds },
        verificationStatus: "VERIFIED",
        ...publicProfileInstructorWhere,
      },
    });
    if (teachers.length !== input.instructorIds.length) {
      throw badRequest("All featured instructors must be verified with a public profile");
    }
  }

  if (input.reviewIds.length > 0) {
    const reviews = await prisma.review.findMany({
      where: { id: { in: input.reviewIds }, status: "APPROVED" },
    });
    if (reviews.length !== input.reviewIds.length) {
      throw badRequest("All featured reviews must exist and be approved");
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.homepageHeroCourse.deleteMany();
    if (input.heroCourseId) {
      await tx.homepageHeroCourse.create({ data: { courseId: input.heroCourseId } });
    }

    await tx.homepageInstructorSpotlight.deleteMany();
    if (input.instructorIds.length > 0) {
      await tx.homepageInstructorSpotlight.createMany({
        data: input.instructorIds.map((teacherProfileId, index) => ({
          teacherProfileId,
          sortOrder: index,
        })),
      });
    }

    await tx.homepageReviewSpotlight.deleteMany();
    if (input.reviewIds.length > 0) {
      await tx.homepageReviewSpotlight.createMany({
        data: input.reviewIds.map((reviewId, index) => ({
          reviewId,
          sortOrder: index,
        })),
      });
    }
  });

  return getHomepageCms();
}
