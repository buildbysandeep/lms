import { prisma } from "../../../lib/prisma.js";
import { filterReplyMessages, isSeedDuplicateMessage } from "../../../lib/qna-messages.js";
import { forbidden, notFound } from "../../../lib/errors.js";
import { assertCourseOwnership } from "../shared/course-access.service.js";
import { markTeacherNotificationsReadForThread } from "../../../lib/teacher-notifications.js";

async function assertThreadOwnership(threadId: string, teacherProfileId: string | null) {
  const thread = await prisma.qnAThread.findUnique({
    where: { id: threadId },
    include: { course: { select: { id: true, title: true, instructorId: true } } },
  });
  if (!thread) throw notFound("Thread not found");
  if (teacherProfileId !== null && thread.course.instructorId !== teacherProfileId) {
    throw forbidden("Not your thread");
  }
  return thread;
}

export async function listThreads(
  teacherProfileId: string,
  filter: { courseId?: string; status?: "OPEN" | "ANSWERED" | "LOCKED" },
) {
  const teacherCourseIds = (
    await prisma.course.findMany({
      where: { instructorId: teacherProfileId },
      select: { id: true },
    })
  ).map((c) => c.id);

  const where: Record<string, unknown> = { courseId: { in: teacherCourseIds } };
  if (filter.courseId) where.courseId = filter.courseId;
  if (filter.status) where.status = filter.status;

  const threads = await prisma.qnAThread.findMany({
    where,
    orderBy: { lastActivityAt: "desc" },
    include: {
      course: { select: { id: true, title: true } },
      _count: { select: { messages: true } },
      messages: {
        take: 1,
        orderBy: { createdAt: "asc" },
        select: { authorId: true, body: true },
      },
    },
  });

  const authorIds = threads.map((t) => t.authorId);
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, name: true, avatarUrl: true },
  });
  const authorMap = new Map(authors.map((a) => [a.id, a]));

  const [unanswered, answered] = await Promise.all([
    prisma.qnAThread.count({
      where: { courseId: { in: teacherCourseIds }, status: "OPEN" },
    }),
    prisma.qnAThread.count({
      where: { courseId: { in: teacherCourseIds }, status: "ANSWERED" },
    }),
  ]);

  return {
    items: threads.map((t) => {
      const first = t.messages[0];
      const seed = first ? isSeedDuplicateMessage(t, first) : false;
      const replyCount = Math.max(0, t._count.messages - (seed ? 1 : 0));
      return {
      id: t.id,
      title: t.title,
      preview: t.body,
      status: t.status,
      replyCount,
      course: t.course,
      moduleHint: t.moduleHint,
      author: authorMap.get(t.authorId) ?? null,
      lastActivityAt: t.lastActivityAt,
      createdAt: t.createdAt,
    };
    }),
    stats: { unanswered, answered, total: unanswered + answered },
  };
}

export async function listCourseThreads(
  courseId: string,
  teacherProfileId: string | null,
  filter: { status?: "OPEN" | "ANSWERED" | "LOCKED" },
) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const where: Record<string, unknown> = { courseId };
  if (filter.status) where.status = filter.status;

  const threads = await prisma.qnAThread.findMany({
    where,
    orderBy: { lastActivityAt: "desc" },
    include: {
      course: { select: { id: true, title: true } },
      _count: { select: { messages: true } },
      messages: {
        take: 1,
        orderBy: { createdAt: "asc" },
        select: { authorId: true, body: true },
      },
    },
  });

  const authorIds = threads.map((t) => t.authorId);
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, name: true, avatarUrl: true },
  });
  const authorMap = new Map(authors.map((a) => [a.id, a]));

  const [unanswered, answered] = await Promise.all([
    prisma.qnAThread.count({ where: { courseId, status: "OPEN" } }),
    prisma.qnAThread.count({ where: { courseId, status: "ANSWERED" } }),
  ]);

  return {
    items: threads.map((t) => {
      const first = t.messages[0];
      const seed = first ? isSeedDuplicateMessage(t, first) : false;
      const replyCount = Math.max(0, t._count.messages - (seed ? 1 : 0));
      return {
        id: t.id,
        title: t.title,
        preview: t.body,
        status: t.status,
        replyCount,
        course: t.course,
        moduleHint: t.moduleHint,
        author: authorMap.get(t.authorId) ?? null,
        lastActivityAt: t.lastActivityAt,
        createdAt: t.createdAt,
      };
    }),
    stats: { unanswered, answered, total: unanswered + answered },
  };
}

export async function getThread(threadId: string, teacherProfileId: string | null) {
  const thread = await assertThreadOwnership(threadId, teacherProfileId);
  if (teacherProfileId) {
    void markTeacherNotificationsReadForThread(teacherProfileId, threadId);
  }
  const messages = await prisma.qnAMessage.findMany({
    where: { threadId },
    orderBy: { createdAt: "asc" },
  });
  const authorIds = new Set<string>([thread.authorId, ...messages.map((m) => m.authorId)]);
  const authors = await prisma.user.findMany({
    where: { id: { in: Array.from(authorIds) } },
    select: { id: true, name: true, avatarUrl: true, kind: true },
  });
  const authorMap = new Map(authors.map((a) => [a.id, a]));

  const replyMessages = filterReplyMessages(thread, messages);

  return {
    thread: {
      id: thread.id,
      title: thread.title,
      body: thread.body,
      status: thread.status,
      moduleHint: thread.moduleHint,
      course: thread.course,
      author: authorMap.get(thread.authorId) ?? null,
      lastActivityAt: thread.lastActivityAt,
      createdAt: thread.createdAt,
    },
    messages: replyMessages.map((m) => ({
      id: m.id,
      body: m.body,
      attachments: m.attachments,
      authorKind: m.authorKind,
      author: authorMap.get(m.authorId) ?? null,
      createdAt: m.createdAt,
    })),
  };
}

export async function reply(
  threadId: string,
  teacherProfileId: string | null,
  userId: string,
  body: string,
  attachments?: unknown,
) {
  await assertThreadOwnership(threadId, teacherProfileId);
  const authorKind = teacherProfileId === null ? "ADMIN" : "TEACHER";
  const msg = await prisma.qnAMessage.create({
    data: {
      threadId,
      authorId: userId,
      authorKind,
      body,
      attachments: (attachments ?? null) as never,
    },
  });
  await prisma.qnAThread.update({
    where: { id: threadId },
    data: { lastActivityAt: new Date(), status: "ANSWERED" },
  });
  return msg;
}

export async function markAnswered(threadId: string, teacherProfileId: string | null) {
  await assertThreadOwnership(threadId, teacherProfileId);
  return prisma.qnAThread.update({
    where: { id: threadId },
    data: { status: "ANSWERED" },
  });
}
