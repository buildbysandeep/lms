import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { requireEnrollment } from "../shared/enrollment-access.service.js";

async function getReadableAnnouncement(announcementId: string, studentId: string) {
  const ann = await prisma.courseAnnouncement.findUnique({
    where: { id: announcementId },
    include: {
      course: { select: { id: true, title: true, slug: true } },
    },
  });
  if (!ann || ann.status !== "SENT") throw notFound("Announcement not found");
  await requireEnrollment(studentId, ann.courseId);
  return ann;
}

/** Record a read (idempotent). Opening the announcement dialog calls this. */
export async function markAnnouncementRead(announcementId: string, studentId: string) {
  const ann = await getReadableAnnouncement(announcementId, studentId);

  const existing = await prisma.courseAnnouncementRead.findUnique({
    where: { announcementId_studentId: { announcementId, studentId } },
  });
  if (existing) {
    return { readAt: existing.readAt, alreadyRead: true };
  }

  const read = await prisma.$transaction(async (tx) => {
    const row = await tx.courseAnnouncementRead.create({
      data: { announcementId, studentId },
    });
    await tx.courseAnnouncement.update({
      where: { id: announcementId },
      data: { opens: { increment: 1 } },
    });
    return row;
  });

  return { readAt: read.readAt, alreadyRead: false, courseId: ann.courseId };
}

export async function getAnnouncementForStudent(announcementId: string, studentId: string) {
  const ann = await getReadableAnnouncement(announcementId, studentId);
  const read = await prisma.courseAnnouncementRead.findUnique({
    where: { announcementId_studentId: { announcementId, studentId } },
  });

  return {
    id: ann.id,
    title: ann.title,
    body: ann.body,
    sentAt: ann.sentAt,
    courseId: ann.course.id,
    courseTitle: ann.course.title,
    courseSlug: ann.course.slug,
    isRead: Boolean(read),
    readAt: read?.readAt ?? null,
  };
}

/** Navbar feed: recent announcements across enrolled courses. */
export async function listStudentAnnouncements(studentId: string, limit = 20) {
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId, status: { in: ["ACTIVE", "COMPLETED"] } },
    select: { courseId: true },
  });
  const courseIds = enrollments.map((e) => e.courseId);
  if (courseIds.length === 0) {
    return { unreadCount: 0, items: [] as const };
  }

  const announcements = await prisma.courseAnnouncement.findMany({
    where: { courseId: { in: courseIds }, status: "SENT" },
    orderBy: { sentAt: "desc" },
    take: limit,
    include: {
      course: { select: { id: true, title: true, slug: true } },
      reads: { where: { studentId }, select: { readAt: true }, take: 1 },
    },
  });

  const items = announcements.map((a) => ({
    id: a.id,
    title: a.title,
    sentAt: a.sentAt,
    courseId: a.course.id,
    courseTitle: a.course.title,
    courseSlug: a.course.slug,
    isRead: a.reads.length > 0,
    readAt: a.reads[0]?.readAt ?? null,
  }));

  const unreadCount = await prisma.courseAnnouncement.count({
    where: {
      courseId: { in: courseIds },
      status: "SENT",
      reads: { none: { studentId } },
    },
  });

  return { unreadCount, items };
}

export async function getUnreadCount(studentId: string) {
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId, status: { in: ["ACTIVE", "COMPLETED"] } },
    select: { courseId: true },
  });
  const courseIds = enrollments.map((e) => e.courseId);
  if (courseIds.length === 0) return { unreadCount: 0 };

  const unreadCount = await prisma.courseAnnouncement.count({
    where: {
      courseId: { in: courseIds },
      status: "SENT",
      reads: { none: { studentId } },
    },
  });
  return { unreadCount };
}
