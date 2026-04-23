import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./students.service.js";

const filterSchema = z.object({
  q: z.string().optional(),
  band: z
    .enum(["accelerated", "on-track", "struggling", "completed", "not-started"])
    .optional(),
  sortBy: z.enum(["lastActive", "progress", "name"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export async function list(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { courseId } = request.params as { courseId: string };
  const q = filterSchema.parse(request.query ?? {});
  const [items, stats] = await Promise.all([
    service.listStudents(courseId, teacherId, q),
    service.courseStudentStats(courseId, teacherId),
  ]);
  return { ...items, stats };
}
