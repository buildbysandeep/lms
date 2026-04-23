import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./qna.service.js";

const listSchema = z.object({
  courseId: z.string().cuid().optional(),
  status: z.enum(["OPEN", "ANSWERED", "LOCKED"]).optional(),
});

const replySchema = z.object({
  body: z.string().min(1).max(5000),
  attachments: z.array(z.unknown()).optional(),
});

export async function list(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const q = listSchema.parse(request.query ?? {});
  return service.listThreads(teacherId, q);
}

export async function get(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.getThread(id, teacherId);
}

export async function reply(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const userId = request.currentUser!.id;
  const { id } = request.params as { id: string };
  const body = replySchema.parse(request.body);
  return service.reply(id, teacherId, userId, body.body, body.attachments);
}

export async function markAnswered(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.markAnswered(id, teacherId);
}
