import type { Enrollment, Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound, badRequest } from "../../../lib/errors.js";
import { env } from "../../../env.js";
import { enrollFreeOrDevCourse } from "../../../lib/commerce.js";
import { getActiveGateway } from "../../payments/gateway.registry.js";
import { resolveLessonVideoPlayback } from "../../../lib/lesson-video-playback.js";
import { resolveIntroVideoPlayback } from "../../../lib/intro-video-playback.js";
import { ensureTeacherSlug } from "../../../lib/teacher-slug.js";
import {
  publiclyListedInstructorWhere,
  publishedCourseFromListedInstructorWhere,
} from "../../../lib/public-teacher.js";
import { parseAssignmentBody } from "../../../lib/lesson-resources.js";

async function publicInstructorRef(instructor: {
  id: string;
  slug: string | null;
  profilePublic: boolean;
  user: { name: string; avatarUrl: string | null };
  headline?: string | null;
  rating?: number;
  bio?: string | null;
}) {
  const slug = instructor.profilePublic
    ? instructor.slug ?? (await ensureTeacherSlug(instructor.id, instructor.user.name))
    : null;
  return {
    id: instructor.id,
    slug,
    profilePublic: instructor.profilePublic,
    name: instructor.user.name,
    avatarUrl: instructor.user.avatarUrl,
    ...(instructor.headline !== undefined ? { headline: instructor.headline } : {}),
    ...(instructor.rating !== undefined ? { rating: instructor.rating } : {}),
    ...(instructor.bio !== undefined ? { bio: instructor.bio } : {}),
  };
}

/**
 * Resolve playable video URLs for a FREE-PREVIEW lesson on the public course
 * page. Mirrors the enrolled-lesson resolver: prefer Cloudflare Stream HLS,
 * else a public CDN MP4 / signed R2 playback-proxy URL. Anyone may watch a
 * preview, so the playback token is bound to a synthetic "preview" subject.
 */
async function resolvePreviewVideo(lesson: {
  id: string;
  videoAssetId?: string | null;
  videoStreamUid: string | null;
  videoHlsUrl: string | null;
  videoStatus: string | null;
  videoKey: string | null;
  videoUrl: string | null;
  videoPosterUrl?: string | null;
}): Promise<{ hlsUrl: string | null; videoUrl: string | null }> {
  const playback = await resolveLessonVideoPlayback(
    { ...lesson, videoPosterUrl: lesson.videoPosterUrl ?? null },
    "preview",
  );
  return { hlsUrl: playback.hlsUrl, videoUrl: playback.videoUrl };
}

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
    include: {
      _count: {
        select: { courses: { where: publishedCourseFromListedInstructorWhere } },
      },
    },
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
    ...publishedCourseFromListedInstructorWhere,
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
    items: await Promise.all(
      courses.map(async (c) => ({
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
        instructor: await publicInstructorRef(c.instructor),
        inWishlist: wishlistSet.has(c.id),
        isEnrolled: enrolledSet.has(c.id),
      })),
    ),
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
        where: { status: "APPROVED" },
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

  if (course.instructor.publicDisabled && !isEnrolled) {
    throw notFound("Course not found");
  }

  // Resolve curriculum + playable URLs for free-preview lessons (so the public
  // course page can actually play them). Non-preview lessons expose no URL.
  const curriculum = (
    await Promise.all(
      course.modules.map(async (m) => ({
        id: m.id,
        title: m.title,
        durationMins: m.durationMins,
        lessons: await Promise.all(
          m.lessons
            .filter((l) => l.isPublished)
            .map(async (l) => {
              const preview = l.isPreview
                ? await resolvePreviewVideo({
                    id: l.id,
                    videoAssetId: l.videoAssetId,
                    videoStreamUid: l.videoStreamUid,
                    videoHlsUrl: l.videoHlsUrl,
                    videoStatus: l.videoStatus,
                    videoKey: l.videoKey,
                    videoUrl: l.videoUrl,
                    videoPosterUrl: l.videoPosterUrl,
                  })
                : { hlsUrl: null, videoUrl: null };
              return {
                id: l.id,
                title: l.title,
                lessonType: l.lessonType,
                durationMins: l.durationMins,
                isPreview: l.isPreview,
                previewHlsUrl: preview.hlsUrl,
                previewVideoUrl: preview.videoUrl,
                previewPosterUrl: l.isPreview ? l.videoPosterUrl ?? null : null,
                previewDescription: l.isPreview ? l.description : null,
                previewBody:
                  l.isPreview && l.lessonType === "READING" && typeof l.body === "string"
                    ? l.body
                    : null,
                previewInstructions:
                  l.isPreview && l.lessonType === "ASSIGNMENT"
                    ? parseAssignmentBody(l.body)?.instructions ?? null
                    : null,
              };
            }),
        ),
      })),
    )
  )
    // Hide modules that have no published lessons from the public page.
    .filter((m) => m.lessons.length > 0);

  const introPlayback = await resolveIntroVideoPlayback(
    {
      id: course.instructor.id,
      introVideoUrl: course.instructor.introVideoUrl,
      introVideoKey: course.instructor.introVideoKey,
    },
    "preview",
  );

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
    learningOutcomes: course.learningOutcomes,
    isFeatured: course.isFeatured,
    isBestseller: course.isBestseller,
    publishedAt: course.publishedAt,
    category: course.category ? { name: course.category.name, slug: course.category.slug } : null,
    instructor: {
      ...(await publicInstructorRef({
        id: course.instructor.id,
        slug: course.instructor.slug,
        profilePublic: course.instructor.profilePublic,
        user: course.instructor.user,
        headline: course.instructor.headline,
        rating: course.instructor.rating,
        bio: course.instructor.user.bio,
      })),
      introVideoHlsUrl: introPlayback.hlsUrl,
      introVideoUrl: introPlayback.videoUrl,
      introVideoPosterUrl: introPlayback.posterUrl,
    },
    curriculum,
    reviews: course.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      teacherResponse: r.teacherResponse,
      respondedAt: r.respondedAt,
      createdAt: r.createdAt,
      studentName: r.student.user.name,
      studentAvatar: r.student.user.avatarUrl,
    })),
    inWishlist,
    isEnrolled,
  };
}

export async function enroll(studentId: string, courseId: string): Promise<EnrollResult> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { instructor: { select: { publicDisabled: true } } },
  });
  if (!course || course.status !== "PUBLISHED" || course.instructor.publicDisabled) {
    throw notFound("Course not available");
  }

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) return { kind: "enrolled", enrollment: existing };

  if (course.priceCents === 0) {
    const enrollment = await enrollFreeOrDevCourse(studentId, courseId, { provider: "free" });
    return { kind: "enrolled", enrollment };
  }

  // Sensitive action gate: require a verified email before paying for a course.
  const profile = await prisma.studentProfile.findUnique({
    where: { id: studentId },
    select: { user: { select: { emailVerifiedAt: true } } },
  });
  if (profile && !profile.user.emailVerifiedAt) {
    throw badRequest(
      "Please verify your email address before purchasing a course.",
      "EMAIL_NOT_VERIFIED",
    );
  }

  const gateway = getActiveGateway();
  if (gateway) {
    const { paymentUrl } = await gateway.startCheckout({ studentId, courseId });
    return { kind: "checkout", paymentUrl };
  }

  if (env.NODE_ENV !== "production" && env.ALLOW_INSECURE_CHECKOUT) {
    const enrollment = await enrollFreeOrDevCourse(studentId, courseId, { provider: "dev_insecure" });
    return { kind: "enrolled", enrollment };
  }

  throw badRequest(
    "Paid enrollment requires a configured payment gateway (e.g. Easebuzz). Set the gateway credentials (or ALLOW_INSECURE_CHECKOUT=true in development only).",
    "PAYMENT_NOT_CONFIGURED",
  );
}
