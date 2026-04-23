import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./wishlist.service.js";

const addSchema = z.object({ courseId: z.string() });

export async function list(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  return service.list(studentId);
}

export async function add(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const { courseId } = addSchema.parse(request.body);
  const item = await service.add(studentId, courseId);
  return { item };
}

export async function remove(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  const { courseId } = request.params as { courseId: string };
  await service.remove(studentId, courseId);
  return { ok: true };
}
