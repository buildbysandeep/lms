import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./lessons.service.js";

const progressSchema = z.object({
  percentWatched: z.number().min(0).max(100).optional(),
  lastPositionSec: z.number().min(0).optional(),
  completed: z.boolean().optional(),
});

export async function getLesson(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  return service.getLesson(studentId, id);
}

export async function updateProgress(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  const body = progressSchema.parse(request.body ?? {});
  return service.updateProgress(studentId, id, body);
}

export async function resume(request: FastifyRequest) {
  const { courseId } = request.params as { courseId: string };
  const studentId = request.currentUser!.studentProfileId!;
  return service.resume(studentId, courseId);
}
