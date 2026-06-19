import { prisma } from "../../../lib/prisma.js";
import dayjs from "dayjs";

export async function getOverview(studentId: string) {
  const [profile, enrollments, recentActivity, nextMilestone] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: {
        user: true,
        _count: { select: { certificates: true, enrollments: true, wishlistItems: true } },
      },
    }),
    prisma.enrollment.findMany({
      where: { studentId },
      orderBy: { lastAccessedAt: "desc" },
      include: {
        course: {
          include: {
            instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
            category: true,
          },
        },
      },
    }),
    prisma.activityEvent.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.enrollment.findFirst({
      where: { studentId, status: "ACTIVE", progressPercent: { lt: 100 } },
      orderBy: { progressPercent: "desc" },
      include: { course: { select: { title: true } } },
    }),
  ]);

  if (!profile) throw new Error("Profile not found");

  const active = enrollments.filter((e) => e.status === "ACTIVE");
  const completed = enrollments.filter((e) => e.status === "COMPLETED");

  return {
    profile: {
      id: profile.id,
      name: profile.user.name,
      avatarUrl: profile.user.avatarUrl,
      headline: profile.headline,
      joinedAt: profile.joinedAt,
    },
    stats: {
      totalXP: profile.totalXP,
      weeklyXP: profile.weeklyXP,
      weeklyGoalXP: profile.weeklyGoalXP,
      streakDays: profile.streakDays,
      longestStreak: profile.longestStreak,
      enrollmentCount: profile._count.enrollments,
      certificateCount: profile._count.certificates,
      wishlistCount: profile._count.wishlistItems,
      activeCount: active.length,
      completedCount: completed.length,
    },
    activeCourses: active.map((e) => ({
      id: e.course.id,
      enrollmentId: e.id,
      slug: e.course.slug,
      title: e.course.title,
      subtitle: e.course.subtitle,
      thumbnailUrl: e.course.thumbnailUrl,
      progressPercent: e.progressPercent,
      completedUnits: e.completedUnits,
      totalUnits: e.totalUnits,
      lastAccessedAt: e.lastAccessedAt,
      category: e.course.category ? e.course.category.name : null,
      instructor: {
        name: e.course.instructor.user.name,
        avatarUrl: e.course.instructor.user.avatarUrl,
      },
    })),
    completedCourses: completed.map((e) => ({
      id: e.course.id,
      slug: e.course.slug,
      title: e.course.title,
      thumbnailUrl: e.course.thumbnailUrl,
      completedAt: e.createdAt,
    })),
    recentActivity: recentActivity.map((a) => ({
      id: a.id,
      type: a.type,
      title: a.title,
      details: a.details,
      createdAt: a.createdAt,
      relative: dayjs(a.createdAt).fromNow ? dayjs(a.createdAt).fromNow() : null,
    })),
    nextMilestone: nextMilestone
      ? {
          enrollmentId: nextMilestone.id,
          courseId: nextMilestone.courseId,
          courseTitle: nextMilestone.course.title,
          progressPercent: nextMilestone.progressPercent,
        }
      : null,
  };
}
