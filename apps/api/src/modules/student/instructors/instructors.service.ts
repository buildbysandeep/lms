import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { resolveIntroVideoPlayback } from "../../../lib/intro-video-playback.js";
import { ensureTeacherSlug } from "../../../lib/teacher-slug.js";

function parseExpertise(raw: string | null): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(/[,;|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function getPublicInstructorProfile(slugOrLegacyId: string) {
  const include = {
    user: { select: { name: true, avatarUrl: true, bio: true } },
    courses: {
      where: { status: "PUBLISHED" as const },
      orderBy: [{ isFeatured: "desc" as const }, { totalStudents: "desc" as const }],
      include: { category: { select: { name: true, slug: true } } },
    },
  };

  let teacher =
    (await prisma.teacherProfile.findUnique({ where: { slug: slugOrLegacyId }, include })) ??
    (await prisma.teacherProfile.findUnique({ where: { id: slugOrLegacyId }, include }));

  if (!teacher) throw notFound("Instructor not found");

  if (!teacher.profilePublic || teacher.publicDisabled) {
    throw notFound("Instructor not found");
  }

  const resolvedSlug = teacher.slug ?? (await ensureTeacherSlug(teacher.id, teacher.user.name));
  if (!teacher.slug) {
    teacher =
      (await prisma.teacherProfile.findUnique({ where: { slug: resolvedSlug }, include })) ?? teacher;
  }

  const introPlayback = await resolveIntroVideoPlayback(
    {
      id: teacher.id,
      introVideoUrl: teacher.introVideoUrl,
      introVideoKey: teacher.introVideoKey,
    },
    "preview",
  );

  const published = teacher.courses;
  const totalStudents = published.reduce((sum, c) => sum + c.totalStudents, 0);
  const totalReviews = published.reduce((sum, c) => sum + c.totalReviews, 0);
  const weighted = published.reduce(
    (acc, c) => {
      if (!c.totalReviews) return acc;
      return { sum: acc.sum + c.avgRating * c.totalReviews, count: acc.count + c.totalReviews };
    },
    { sum: 0, count: 0 },
  );
  const publicRating = weighted.count ? +(weighted.sum / weighted.count).toFixed(2) : teacher.rating;

  const courseIds = published.map((c) => c.id);
  const recentReviews =
    courseIds.length > 0
      ? await prisma.review.findMany({
          where: { courseId: { in: courseIds }, status: "APPROVED" },
          orderBy: { createdAt: "desc" },
          take: 8,
          include: {
            course: { select: { title: true, slug: true } },
            student: { include: { user: { select: { name: true, avatarUrl: true } } } },
          },
        })
      : [];

  return {
    id: teacher.id,
    slug: teacher.slug ?? resolvedSlug,
    name: teacher.user.name,
    avatarUrl: teacher.user.avatarUrl,
    bio: teacher.user.bio,
    headline: teacher.headline,
    expertise: parseExpertise(teacher.expertise),
    verificationStatus: teacher.verificationStatus,
    contributorTier: teacher.contributorTier,
    joinedAt: teacher.joinedAt,
    social: {
      linkedInUrl: teacher.linkedInUrl,
      websiteUrl: teacher.websiteUrl,
      youtubeUrl: teacher.youtubeUrl,
      twitterHandle: teacher.twitterHandle,
    },
    introVideo: {
      hlsUrl: introPlayback.hlsUrl,
      videoUrl: introPlayback.videoUrl,
      posterUrl: introPlayback.posterUrl,
    },
    stats: {
      publishedCourses: published.length,
      totalStudents,
      publicRating,
      totalReviews,
    },
    courses: published.map((c) => ({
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
      isBestseller: c.isBestseller,
      isFeatured: c.isFeatured,
      category: c.category ? { name: c.category.name, slug: c.category.slug } : null,
    })),
    reviews: recentReviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      course: { title: r.course.title, slug: r.course.slug },
      student: {
        name: r.student.user.name,
        avatarUrl: r.student.user.avatarUrl,
      },
    })),
  };
}
