import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { ensureTeacherSlug } from "../../../lib/teacher-slug.js";
import { requireEnrollment } from "../shared/enrollment-access.service.js";

export async function getCourseHome(studentId: string, courseId: string) {
  await requireEnrollment(studentId, courseId);

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      category: true,
      instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } } },
      },
      announcements: {
        where: { status: "SENT" },
        orderBy: { sentAt: "desc" },
        take: 5,
      },
      reviews: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { student: { include: { user: { select: { name: true, avatarUrl: true } } } } },
      },
    },
  });
  if (!course) throw notFound("Course not found");

  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (!enrollment) throw notFound("Enrollment not found");

  const lessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const progressRecords = await prisma.lessonProgress.findMany({
    where: { studentId, lessonId: { in: lessonIds } },
  });
  const progressByLesson = new Map(progressRecords.map((p) => [p.lessonId, p]));

  const threadCount = await prisma.qnAThread.count({ where: { courseId } });

  const announcementIds = course.announcements.map((a) => a.id);
  const readRows =
    announcementIds.length > 0
      ? await prisma.courseAnnouncementRead.findMany({
          where: { studentId, announcementId: { in: announcementIds } },
          select: { announcementId: true, readAt: true },
        })
      : [];
  const readByAnnouncement = new Map(readRows.map((r) => [r.announcementId, r.readAt]));

  const myReview =
    enrollment.status === "COMPLETED"
      ? await prisma.review.findUnique({
          where: { courseId_studentId: { courseId, studentId } },
          select: {
            id: true,
            rating: true,
            comment: true,
            status: true,
            teacherResponse: true,
            respondedAt: true,
            createdAt: true,
          },
        })
      : null;

  // Find next lesson to resume
  let resumeLesson: { id: string; title: string; moduleTitle: string } | null = null;
  outer: for (const m of course.modules) {
    for (const l of m.lessons) {
      if (!l.isPublished) continue;
      const prog = progressByLesson.get(l.id);
      if (!prog || !prog.completedAt) {
        resumeLesson = { id: l.id, title: l.title, moduleTitle: m.title };
        break outer;
      }
    }
  }

  return {
    course: {
      id: course.id,
      slug: course.slug,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      totalHours: course.totalHours,
      totalModules: course.totalModules,
      avgRating: course.avgRating,
      totalReviews: course.totalReviews,
      category: course.category?.name ?? null,
      instructor: {
        id: course.instructor.id,
        slug:
          course.instructor.profilePublic && !course.instructor.publicDisabled
            ? course.instructor.slug ??
              (await ensureTeacherSlug(course.instructor.id, course.instructor.user.name))
            : null,
        profilePublic: course.instructor.profilePublic,
        name: course.instructor.user.name,
        avatarUrl: course.instructor.user.avatarUrl,
      },
    },
    enrollment: {
      progressPercent: enrollment.progressPercent,
      completedUnits: enrollment.completedUnits,
      totalUnits: enrollment.totalUnits,
      lastAccessedAt: enrollment.lastAccessedAt,
      status: enrollment.status,
    },
    curriculum: course.modules
      .map((m) => ({
        id: m.id,
        title: m.title,
        durationMins: m.durationMins,
        lessons: m.lessons
          .filter((l) => l.isPublished)
          .map((l) => {
            const prog = progressByLesson.get(l.id);
            return {
              id: l.id,
              title: l.title,
              lessonType: l.lessonType,
              durationMins: l.durationMins,
              isPublished: l.isPublished,
              percentWatched: prog?.percentWatched ?? 0,
              completedAt: prog?.completedAt ?? null,
            };
          }),
      }))
      .filter((m) => m.lessons.length > 0),
    announcements: course.announcements.map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      sentAt: a.sentAt,
      isRead: readByAnnouncement.has(a.id),
      readAt: readByAnnouncement.get(a.id) ?? null,
    })),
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
    resumeLesson,
    qnaCount: threadCount,
    myReview,
  };
}
