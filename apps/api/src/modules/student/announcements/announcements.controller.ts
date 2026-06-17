import type { FastifyRequest } from "fastify";
import * as service from "./announcements.service.js";

export async function list(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const limit = Number((request.query as { limit?: string }).limit) || 20;
  return service.listStudentAnnouncements(studentId, Math.min(limit, 50));
}

export async function unreadCount(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  return service.getUnreadCount(studentId);
}

export async function getOne(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const { id } = request.params as { id: string };
  return service.getAnnouncementForStudent(id, studentId);
}

export async function markRead(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const { id } = request.params as { id: string };
  return service.markAnnouncementRead(id, studentId);
}
