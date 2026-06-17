import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./announcements.service.js";

const createSchema = z.object({
  title: z.string().min(2).max(200),
  body: z.string().min(1).max(5000),
  status: z.enum(["DRAFT", "SCHEDULED", "SENT"]).default("DRAFT"),
  scheduledAt: z.string().datetime().nullable().optional(),
});

const updateSchema = createSchema.partial();

export async function list(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { courseId } = request.params as { courseId: string };
  return service.listAnnouncements(courseId, teacherId);
}

export async function create(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const userId = request.currentUser!.id;
  const { courseId } = request.params as { courseId: string };
  const body = createSchema.parse(request.body);
  return service.createAnnouncement(courseId, teacherId, userId, body);
}

export async function update(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  const body = updateSchema.parse(request.body);
  return service.updateAnnouncement(id, teacherId, body);
}

export async function remove(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.deleteAnnouncement(id, teacherId);
}

export async function send(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.sendAnnouncement(id, teacherId);
}

export async function detail(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.getAnnouncementDetail(id, teacherId);
}
