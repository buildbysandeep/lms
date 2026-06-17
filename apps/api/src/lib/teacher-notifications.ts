import type { TeacherNotificationKind } from "@prisma/client";
import { prisma } from "./prisma.js";

export type NotifyTeacherInput = {
  teacherProfileId: string;
  kind: TeacherNotificationKind;
  title: string;
  body?: string;
  href?: string;
  metadata?: Record<string, unknown>;
};

export async function notifyTeacher(input: NotifyTeacherInput) {
  await prisma.teacherNotification.create({
    data: {
      teacherProfileId: input.teacherProfileId,
      kind: input.kind,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
      metadata: (input.metadata ?? null) as never,
    },
  });
}

/** Fire-and-forget — never blocks or throws into the caller. */
export function safeNotifyTeacher(input: NotifyTeacherInput) {
  void notifyTeacher(input).catch(() => {
    /* notification persistence is best-effort */
  });
}

export async function notifyTeacherForCourse(
  courseId: string,
  build: (ctx: {
    courseId: string;
    courseTitle: string;
    instructorId: string;
  }) => Omit<NotifyTeacherInput, "teacherProfileId">,
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, title: true, instructorId: true },
  });
  if (!course) return;
  const payload = build({
    courseId: course.id,
    courseTitle: course.title,
    instructorId: course.instructorId,
  });
  safeNotifyTeacher({ teacherProfileId: course.instructorId, ...payload });
}

export async function markTeacherNotificationsReadForThread(
  teacherProfileId: string,
  threadId: string,
) {
  const rows = await prisma.teacherNotification.findMany({
    where: {
      teacherProfileId,
      readAt: null,
      kind: { in: ["QNA_NEW_QUESTION", "QNA_NEW_REPLY"] },
    },
    select: { id: true, metadata: true },
    take: 100,
  });
  const ids = rows
    .filter((r) => {
      const meta = r.metadata as { threadId?: string } | null;
      return meta?.threadId === threadId;
    })
    .map((r) => r.id);
  if (ids.length === 0) return;
  await prisma.teacherNotification.updateMany({
    where: { id: { in: ids } },
    data: { readAt: new Date() },
  });
}
