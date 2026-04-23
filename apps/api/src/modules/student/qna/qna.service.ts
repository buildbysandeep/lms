import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { forbidden, notFound } from "../../../lib/errors.js";
import { requireEnrollment } from "../shared/enrollment-access.service.js";

export type ThreadFilters = {
  status?: "OPEN" | "ANSWERED" | "LOCKED";
  q?: string;
  sort?: "recent" | "popular" | "unanswered";
  page?: number;
  pageSize?: number;
};

export async function listThreads(studentId: string, courseId: string, filters: ThreadFilters) {
  await requireEnrollment(studentId, courseId);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 50);
  const page = Math.max(filters.page ?? 1, 1);

  const where: Prisma.QnAThreadWhereInput = { courseId };
  if (filters.status) where.status = filters.status;
  if (filters.q) where.title = { contains: filters.q, mode: "insensitive" };

  let orderBy: Prisma.QnAThreadOrderByWithRelationInput = { lastActivityAt: "desc" };
  if (filters.sort === "popular") orderBy = { votes: "desc" };
  if (filters.sort === "unanswered") {
    where.status = "OPEN";
    orderBy = { createdAt: "desc" };
  }

  const [threads, total, voteRecords] = await Promise.all([
    prisma.qnAThread.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        _count: { select: { messages: true } },
      },
    }),
    prisma.qnAThread.count({ where }),
    prisma.qnAThreadVote.findMany({ where: { studentId } }),
  ]);

  const voted = new Set(voteRecords.map((v) => v.threadId));

  const authorIds = Array.from(new Set(threads.map((t) => t.authorId)));
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, name: true, avatarUrl: true, kind: true },
  });
  const authorMap = new Map(authors.map((a) => [a.id, a]));

  const stats = await prisma.qnAThread.groupBy({
    by: ["status"],
    where: { courseId },
    _count: { status: true },
  });
  const statsByStatus: Record<string, number> = { OPEN: 0, ANSWERED: 0, LOCKED: 0 };
  stats.forEach((s) => {
    statsByStatus[s.status] = s._count.status;
  });

  return {
    items: threads.map((t) => {
      const author = authorMap.get(t.authorId);
      return {
        id: t.id,
        title: t.title,
        body: t.body,
        status: t.status,
        isPinned: t.isPinned,
        views: t.views,
        votes: t.votes,
        replies: t._count.messages,
        moduleHint: t.moduleHint,
        lastActivityAt: t.lastActivityAt,
        createdAt: t.createdAt,
        authorName: author?.name ?? "Unknown",
        authorAvatar: author?.avatarUrl ?? null,
        authorKind: author?.kind ?? "STUDENT",
        hasVoted: voted.has(t.id),
      };
    }),
    stats: {
      total: Object.values(statsByStatus).reduce((a, b) => a + b, 0),
      open: statsByStatus.OPEN,
      answered: statsByStatus.ANSWERED,
      locked: statsByStatus.LOCKED,
    },
    page,
    pageSize,
    total,
    totalPages: Math.max(Math.ceil(total / pageSize), 1),
  };
}

export async function getThread(studentId: string, threadId: string) {
  const thread = await prisma.qnAThread.findUnique({
    where: { id: threadId },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      course: { select: { id: true, title: true, slug: true } },
    },
  });
  if (!thread) throw notFound("Thread not found");
  await requireEnrollment(studentId, thread.courseId);

  const authorIds = Array.from(new Set([thread.authorId, ...thread.messages.map((m) => m.authorId)]));
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, name: true, avatarUrl: true, kind: true },
  });
  const authorMap = new Map(authors.map((a) => [a.id, a]));

  const voted = !!(await prisma.qnAThreadVote.findUnique({
    where: { threadId_studentId: { threadId, studentId } },
  }));

  // Increment views
  await prisma.qnAThread.update({ where: { id: threadId }, data: { views: { increment: 1 } } });

  const threadAuthor = authorMap.get(thread.authorId);

  return {
    id: thread.id,
    title: thread.title,
    body: thread.body,
    status: thread.status,
    isPinned: thread.isPinned,
    views: thread.views,
    votes: thread.votes,
    moduleHint: thread.moduleHint,
    createdAt: thread.createdAt,
    course: thread.course,
    author: {
      id: thread.authorId,
      name: threadAuthor?.name ?? "Unknown",
      avatarUrl: threadAuthor?.avatarUrl ?? null,
      kind: threadAuthor?.kind ?? "STUDENT",
    },
    hasVoted: voted,
    messages: thread.messages.map((m) => {
      const a = authorMap.get(m.authorId);
      return {
        id: m.id,
        body: m.body,
        isAccepted: m.isAccepted,
        createdAt: m.createdAt,
        author: {
          id: m.authorId,
          name: a?.name ?? "Unknown",
          avatarUrl: a?.avatarUrl ?? null,
          kind: m.authorKind,
        },
      };
    }),
  };
}

export async function createThread(
  studentId: string,
  userId: string,
  input: { courseId: string; title: string; body: string; moduleHint?: string | null },
) {
  await requireEnrollment(studentId, input.courseId);
  return prisma.qnAThread.create({
    data: {
      courseId: input.courseId,
      authorId: userId,
      title: input.title,
      body: input.body,
      moduleHint: input.moduleHint ?? null,
      messages: {
        create: {
          authorId: userId,
          authorKind: "STUDENT",
          body: input.body,
        },
      },
    },
  });
}

export async function replyToThread(
  studentId: string,
  userId: string,
  threadId: string,
  body: string,
) {
  const thread = await prisma.qnAThread.findUnique({ where: { id: threadId } });
  if (!thread) throw notFound("Thread not found");
  if (thread.status === "LOCKED") throw forbidden("Thread is locked");
  await requireEnrollment(studentId, thread.courseId);

  const msg = await prisma.qnAMessage.create({
    data: { threadId, authorId: userId, authorKind: "STUDENT", body },
  });
  await prisma.qnAThread.update({
    where: { id: threadId },
    data: { lastActivityAt: new Date() },
  });
  return msg;
}

export async function toggleVote(studentId: string, threadId: string) {
  const thread = await prisma.qnAThread.findUnique({ where: { id: threadId } });
  if (!thread) throw notFound("Thread not found");
  const existing = await prisma.qnAThreadVote.findUnique({
    where: { threadId_studentId: { threadId, studentId } },
  });
  if (existing) {
    await prisma.$transaction([
      prisma.qnAThreadVote.delete({
        where: { threadId_studentId: { threadId, studentId } },
      }),
      prisma.qnAThread.update({
        where: { id: threadId },
        data: { votes: { decrement: 1 } },
      }),
    ]);
    return { voted: false };
  }
  await prisma.$transaction([
    prisma.qnAThreadVote.create({ data: { threadId, studentId } }),
    prisma.qnAThread.update({
      where: { id: threadId },
      data: { votes: { increment: 1 } },
    }),
  ]);
  return { voted: true };
}
