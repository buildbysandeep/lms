import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./notifications.service.js";

export async function list(request: FastifyRequest) {
  const userId = request.currentUser!.id;
  const query = z.object({ limit: z.coerce.number().int().min(1).max(50).optional() }).parse(request.query);
  return service.listNotifications(userId, query.limit);
}

export async function unreadCount(request: FastifyRequest) {
  const userId = request.currentUser!.id;
  return service.getUnreadCount(userId);
}

export async function markRead(request: FastifyRequest) {
  const userId = request.currentUser!.id;
  const { id } = z.object({ id: z.string() }).parse(request.params);
  return service.markRead(userId, id);
}

export async function markAllRead(request: FastifyRequest) {
  const userId = request.currentUser!.id;
  return service.markAllRead(userId);
}
