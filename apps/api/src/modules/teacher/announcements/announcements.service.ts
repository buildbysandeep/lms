import { prisma } from "../../../lib/prisma.js";
import { assertCourseOwnership } from "../shared/course-access.service.js";
import { forbidden, notFound } from "../../../lib/errors.js";

async function ensureAnnouncementOwnership(id: string, teacherProfileId: string | null) {
  const ann = await prisma.courseAnnouncement.findUnique({
    where: { id },
    include: { course: { select: { id: true, instructorId: true } } },
  });
  if (!ann) throw notFound("Announcement not found");
  if (teacherProfileId !== null && ann.course.instructorId !== teacherProfileId) {
    throw forbidden("Not your announcement");
  }
  return ann;
}

export async function listAnnouncements(courseId: string, teacherProfileId: string | null) {
  await assertCourseOwnership(courseId, teacherProfileId);
  const [items, sent, scheduled, draftCount, avgOpenRate, activeLearners] = await Promise.all([
    prisma.courseAnnouncement.findMany({
      where: { courseId },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: { _count: { select: { reads: true } } },
    }),
    prisma.courseAnnouncement.count({ where: { courseId, status: "SENT" } }),
    prisma.courseAnnouncement.count({ where: { courseId, status: "SCHEDULED" } }),
    prisma.courseAnnouncement.count({ where: { courseId, status: "DRAFT" } }),
    prisma.courseAnnouncement.aggregate({
      where: { courseId, status: "SENT", reach: { gt: 0 } },
      _avg: { opens: true },
      _sum: { reach: true, opens: true },
    }),
    prisma.enrollment.count({ where: { courseId, status: "ACTIVE" } }),
  ]);

  const openRate =
    (avgOpenRate._sum.reach ?? 0) === 0
      ? 0
      : +(((avgOpenRate._sum.opens ?? 0) / (avgOpenRate._sum.reach ?? 1)) * 100).toFixed(0);

  return {
    items: items.map((a) => ({
      ...a,
      readCount: a._count.reads,
    })),
    stats: {
      sent,
      scheduled,
      draftCount,
      avgOpenRate: openRate,
      activeLearners,
    },
  };
}

export interface AnnouncementInput {
  title: string;
  body: string;
  status: "DRAFT" | "SCHEDULED" | "SENT";
  scheduledAt?: string | null;
}

export async function createAnnouncement(
  courseId: string,
  teacherProfileId: string | null,
  userId: string,
  data: AnnouncementInput,
) {
  await assertCourseOwnership(courseId, teacherProfileId);
  const reach = await prisma.enrollment.count({ where: { courseId, status: "ACTIVE" } });
  return prisma.courseAnnouncement.create({
    data: {
      courseId,
      title: data.title,
      body: data.body,
      status: data.status,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      sentAt: data.status === "SENT" ? new Date() : null,
      reach: data.status === "SENT" ? reach : 0,
      authorId: userId,
    },
  });
}

export async function updateAnnouncement(
  id: string,
  teacherProfileId: string | null,
  data: Partial<AnnouncementInput>,
) {
  const ann = await ensureAnnouncementOwnership(id, teacherProfileId);
  const reach =
    data.status === "SENT" && ann.reach === 0
      ? await prisma.enrollment.count({ where: { courseId: ann.courseId, status: "ACTIVE" } })
      : undefined;

  return prisma.courseAnnouncement.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.body !== undefined && { body: data.body }),
      ...(data.status !== undefined && {
        status: data.status,
        sentAt: data.status === "SENT" ? new Date() : ann.sentAt,
      }),
      ...(data.scheduledAt !== undefined && {
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      }),
      ...(reach !== undefined && { reach }),
    },
  });
}

export async function deleteAnnouncement(id: string, teacherProfileId: string | null) {
  await ensureAnnouncementOwnership(id, teacherProfileId);
  await prisma.courseAnnouncement.delete({ where: { id } });
  return { ok: true };
}

export async function sendAnnouncement(id: string, teacherProfileId: string | null) {
  const ann = await ensureAnnouncementOwnership(id, teacherProfileId);
  const reach = await prisma.enrollment.count({
    where: { courseId: ann.courseId, status: "ACTIVE" },
  });
  return prisma.courseAnnouncement.update({
    where: { id },
    data: {
      status: "SENT",
      sentAt: new Date(),
      reach,
    },
  });
}

export async function getAnnouncementDetail(id: string, teacherProfileId: string | null) {
  const ann = await ensureAnnouncementOwnership(id, teacherProfileId);
  const [readCount, activeLearners] = await Promise.all([
    prisma.courseAnnouncementRead.count({ where: { announcementId: id } }),
    prisma.enrollment.count({ where: { courseId: ann.courseId, status: "ACTIVE" } }),
  ]);
  return {
    id: ann.id,
    title: ann.title,
    body: ann.body,
    status: ann.status,
    sentAt: ann.sentAt,
    scheduledAt: ann.scheduledAt,
    reach: ann.reach || activeLearners,
    readCount,
    activeLearners,
    createdAt: ann.createdAt,
  };
}
