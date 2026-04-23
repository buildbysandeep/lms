import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./reviews.service.js";

const upsertSchema = z.object({
  courseId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

export async function upsert(request: FastifyRequest) {
  const body = upsertSchema.parse(request.body);
  const review = await service.upsert(request.currentUser!.studentProfileId!, body);
  return { review };
}

export async function getMine(request: FastifyRequest) {
  const { courseId } = request.params as { courseId: string };
  return service.getMyReview(request.currentUser!.studentProfileId!, courseId);
}

export async function remove(request: FastifyRequest) {
  const { courseId } = request.params as { courseId: string };
  await service.remove(request.currentUser!.studentProfileId!, courseId);
  return { ok: true };
}
