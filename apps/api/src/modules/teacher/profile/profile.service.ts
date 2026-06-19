import { prisma } from "../../../lib/prisma.js";
import { badRequest, notFound } from "../../../lib/errors.js";
import { syncVideoStatus } from "../../../lib/media.js";
import { resolveIntroVideoPlayback } from "../../../lib/intro-video-playback.js";
import { allocateUniqueTeacherSlug } from "../../../lib/teacher-slug.js";

export interface ProfileUpdate {
  name?: string;
  phone?: string | null;
  location?: string | null;
  headline?: string;
  bio?: string;
  avatarUrl?: string | null;
  expertise?: string;
  linkedInUrl?: string | null;
  websiteUrl?: string | null;
  youtubeUrl?: string | null;
  twitterHandle?: string | null;
  introVideoUrl?: string | null;
  /** MediaAsset id when the intro was uploaded (stored in introVideoKey). */
  introVideoAssetId?: string | null;
}

function computeCompleteness(u: {
  avatarUrl: string | null;
  bio: string | null;
  headline: string | null;
  linkedInUrl: string | null;
  websiteUrl: string | null;
  youtubeUrl: string | null;
  twitterHandle: string | null;
  introVideoUrl: string | null;
  expertise: string | null;
}) {
  const checklist = [
    Boolean(u.avatarUrl),
    Boolean(u.bio && u.bio.length >= 100),
    Boolean(u.headline),
    Boolean(u.expertise),
    Boolean(u.linkedInUrl || u.websiteUrl),
    Boolean(u.youtubeUrl || u.twitterHandle),
    Boolean(u.introVideoUrl),
  ];
  const completed = checklist.filter(Boolean).length;
  return Math.round((completed / checklist.length) * 100);
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      teacherProfile: {
        include: {
          courses: {
            where: { status: "PUBLISHED" },
            select: { id: true, totalStudents: true, avgRating: true, totalReviews: true },
          },
        },
      },
    },
  });
  if (!user?.teacherProfile) throw notFound("Teacher profile missing");

  const publishedCourses = user.teacherProfile.courses;
  const totalStudents = publishedCourses.reduce((acc, c) => acc + c.totalStudents, 0);
  const weighted = publishedCourses.reduce(
    (acc, c) => {
      if (!c.totalReviews) return acc;
      return { sum: acc.sum + c.avgRating * c.totalReviews, count: acc.count + c.totalReviews };
    },
    { sum: 0, count: 0 },
  );
  const publicRating = weighted.count ? +(weighted.sum / weighted.count).toFixed(2) : 0;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    location: user.location,
    bio: user.bio,
    teacherProfile: {
      id: user.teacherProfile.id,
      headline: user.teacherProfile.headline,
      expertise: user.teacherProfile.expertise,
      contributorTier: user.teacherProfile.contributorTier,
      verificationStatus: user.teacherProfile.verificationStatus,
      rating: user.teacherProfile.rating,
      linkedInUrl: user.teacherProfile.linkedInUrl,
      websiteUrl: user.teacherProfile.websiteUrl,
      youtubeUrl: user.teacherProfile.youtubeUrl,
      twitterHandle: user.teacherProfile.twitterHandle,
      introVideoUrl: user.teacherProfile.introVideoUrl,
      introVideoAssetId: user.teacherProfile.introVideoKey,
      slug: user.teacherProfile.slug,
      profileCompleteness: user.teacherProfile.profileCompleteness,
      joinedAt: user.teacherProfile.joinedAt,
    },
    publicStats: {
      publishedCourses: publishedCourses.length,
      totalStudents,
      publicRating,
    },
    security: {
      twoFactorEnabled: user.twoFactorEnabled,
    },
  };
}

export async function updateProfile(userId: string, data: ProfileUpdate) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    include: { teacherProfile: true },
  });
  if (!existing?.teacherProfile) throw notFound("Teacher profile missing");

  const userData: Record<string, unknown> = {};
  if (data.name !== undefined) userData.name = data.name;
  if (data.phone !== undefined) userData.phone = data.phone;
  if (data.location !== undefined) userData.location = data.location;
  if (data.bio !== undefined) userData.bio = data.bio;
  if (data.avatarUrl !== undefined) userData.avatarUrl = data.avatarUrl;

  const tpData: Record<string, unknown> = {};
  if (data.headline !== undefined) tpData.headline = data.headline;
  if (data.expertise !== undefined) tpData.expertise = data.expertise;
  if (data.linkedInUrl !== undefined) tpData.linkedInUrl = data.linkedInUrl;
  if (data.websiteUrl !== undefined) tpData.websiteUrl = data.websiteUrl;
  if (data.youtubeUrl !== undefined) tpData.youtubeUrl = data.youtubeUrl;
  if (data.twitterHandle !== undefined) tpData.twitterHandle = data.twitterHandle;
  if (data.introVideoUrl !== undefined) tpData.introVideoUrl = data.introVideoUrl;
  if (data.introVideoAssetId !== undefined) tpData.introVideoKey = data.introVideoAssetId;

  const merged = {
    avatarUrl: (data.avatarUrl ?? existing.avatarUrl) as string | null,
    bio: (data.bio ?? existing.bio) as string | null,
    headline: (data.headline ?? existing.teacherProfile.headline) as string | null,
    expertise: (data.expertise ?? existing.teacherProfile.expertise) as string | null,
    linkedInUrl: (data.linkedInUrl ?? existing.teacherProfile.linkedInUrl) as string | null,
    websiteUrl: (data.websiteUrl ?? existing.teacherProfile.websiteUrl) as string | null,
    youtubeUrl: (data.youtubeUrl ?? existing.teacherProfile.youtubeUrl) as string | null,
    twitterHandle: (data.twitterHandle ?? existing.teacherProfile.twitterHandle) as string | null,
    introVideoUrl: (data.introVideoUrl ?? existing.teacherProfile.introVideoUrl) as string | null,
  };
  tpData.profileCompleteness = computeCompleteness(merged);

  if (data.name !== undefined && data.name.trim() !== existing.name) {
    tpData.slug = await allocateUniqueTeacherSlug(
      data.name.trim(),
      existing.teacherProfile.id,
    );
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: userData }),
    prisma.teacherProfile.update({ where: { userId }, data: tpData }),
  ]);

  return getProfile(userId);
}

export async function updateSecurity(userId: string, twoFactorEnabled: boolean) {
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled },
  });
  return getProfile(userId);
}

export async function getIntroVideoPreview(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { teacherProfile: true },
  });
  if (!user?.teacherProfile) throw notFound("Teacher profile missing");

  const playback = await resolveIntroVideoPlayback(
    {
      id: user.teacherProfile.id,
      introVideoUrl: user.teacherProfile.introVideoUrl,
      introVideoKey: user.teacherProfile.introVideoKey,
    },
    userId,
  );

  return {
    playbackUrl: playback.hlsUrl ?? playback.videoUrl,
    posterUrl: playback.posterUrl,
    status: playback.status,
    assetId: user.teacherProfile.introVideoKey,
  };
}

export async function attachIntroVideo(userId: string, assetId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { teacherProfile: true },
  });
  if (!user?.teacherProfile) throw notFound("Teacher profile missing");

  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!asset || asset.kind !== "VIDEO") throw badRequest("Video asset not found");
  if (asset.ownerUserId && asset.ownerUserId !== userId) {
    throw badRequest("Not your video asset");
  }

  if (asset.provider === "STREAM") {
    await syncVideoStatus(assetId).catch(() => {});
  }
  const fresh = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!fresh) throw badRequest("Video asset not found");

  const playback = await resolveIntroVideoPlayback(
    {
      id: user.teacherProfile.id,
      introVideoUrl: fresh.playbackHlsUrl,
      introVideoKey: fresh.id,
    },
    userId,
  );

  const introVideoUrl = playback.hlsUrl ?? playback.videoUrl ?? fresh.playbackHlsUrl;

  await prisma.teacherProfile.update({
    where: { userId },
    data: {
      introVideoKey: fresh.id,
      introVideoUrl,
      profileCompleteness: computeCompleteness({
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        headline: user.teacherProfile.headline,
        expertise: user.teacherProfile.expertise,
        linkedInUrl: user.teacherProfile.linkedInUrl,
        websiteUrl: user.teacherProfile.websiteUrl,
        youtubeUrl: user.teacherProfile.youtubeUrl,
        twitterHandle: user.teacherProfile.twitterHandle,
        introVideoUrl,
      }),
    },
  });

  return getIntroVideoPreview(userId);
}

export async function getNotificationPrefs(userId: string) {
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: {
      emailQna: true,
      emailEnrollments: true,
      emailReviews: true,
      emailPayouts: true,
      emailMarketing: true,
    },
  });
  if (!profile) throw notFound("Teacher profile not found");
  return profile;
}

export async function updateNotificationPrefs(
  userId: string,
  data: {
    emailQna?: boolean;
    emailEnrollments?: boolean;
    emailReviews?: boolean;
    emailPayouts?: boolean;
    emailMarketing?: boolean;
  },
) {
  return prisma.teacherProfile.update({
    where: { userId },
    data,
    select: {
      emailQna: true,
      emailEnrollments: true,
      emailReviews: true,
      emailPayouts: true,
      emailMarketing: true,
    },
  });
}
