import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./notifications.service.js";

export async function list(request: FastifyRequest) {
  const teacherProfileId = request.currentUser!.teacherProfileId!;
  const query = z.object({ limit: z.coerce.number().int().min(1).max(50).optional() }).parse(request.query);
  return service.listNotifications(teacherProfileId, query.limit);
}

export async function unreadCount(request: FastifyRequest) {
  const teacherProfileId = request.currentUser!.teacherProfileId!;
  return service.getUnreadCount(teacherProfileId);
}

export async function markRead(request: FastifyRequest) {
  const teacherProfileId = request.currentUser!.teacherProfileId!;
  const { id } = z.object({ id: z.string() }).parse(request.params);
  return service.markRead(teacherProfileId, id);
}

export async function markAllRead(request: FastifyRequest) {
  const teacherProfileId = request.currentUser!.teacherProfileId!;
  return service.markAllRead(teacherProfileId);
}
