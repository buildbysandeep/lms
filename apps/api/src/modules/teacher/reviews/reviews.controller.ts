import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./reviews.service.js";

const listSchema = z.object({
  status: z.enum(["all", "unanswered", "five-star"]).default("all"),
  sortBy: z.enum(["newest", "oldest"]).default("newest"),
});

const respondSchema = z.object({
  body: z.string().min(1).max(2000),
});

export async function list(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { courseId } = request.params as { courseId: string };
  const q = listSchema.parse(request.query ?? {});
  return service.listReviews(courseId, teacherId, q);
}

export async function respond(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  const body = respondSchema.parse(request.body);
  return service.respondToReview(id, teacherId, body.body);
}

export async function clearResponse(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.clearResponse(id, teacherId);
}
