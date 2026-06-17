import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./qna.service.js";

const listQuery = z.object({
  status: z.enum(["OPEN", "ANSWERED", "LOCKED"]).optional(),
  q: z.string().optional(),
  sort: z.enum(["recent", "popular", "unanswered"]).optional(),
  page: z.coerce.number().optional(),
  pageSize: z.coerce.number().optional(),
});

const createSchema = z.object({
  courseId: z.string(),
  title: z.string().min(5).max(200),
  body: z.string().min(50).max(5000),
  moduleHint: z.string().nullish(),
});

const replySchema = z.object({ body: z.string().min(1).max(5000) });

export async function listThreads(request: FastifyRequest) {
  const { courseId } = request.params as { courseId: string };
  const q = listQuery.parse(request.query ?? {});
  const studentId = request.currentUser!.studentProfileId!;
  return service.listThreads(studentId, courseId, q);
}

export async function getThread(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  const userId = request.currentUser!.id;
  return service.getThread(studentId, userId, id);
}

export async function createThread(request: FastifyRequest) {
  const body = createSchema.parse(request.body);
  const studentId = request.currentUser!.studentProfileId!;
  const userId = request.currentUser!.id;
  return service.createThread(studentId, userId, body);
}

export async function reply(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const body = replySchema.parse(request.body);
  const studentId = request.currentUser!.studentProfileId!;
  const userId = request.currentUser!.id;
  return service.replyToThread(studentId, userId, id, body.body);
}

export async function vote(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  return service.toggleVote(studentId, id);
}

export async function listReplyNotifications(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const userId = request.currentUser!.id;
  return service.listQnaReplyNotifications(studentId, userId);
}

export async function qnaReplyUnreadCount(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const userId = request.currentUser!.id;
  return service.getQnaReplyUnreadCount(studentId, userId);
}
