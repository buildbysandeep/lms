import type { FastifyRequest } from "fastify";
import * as service from "./certificates.service.js";

export async function list(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  return service.list(studentId);
}

export async function get(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  return service.get(studentId, id);
}
