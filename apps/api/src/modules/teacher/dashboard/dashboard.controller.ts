import type { FastifyRequest } from "fastify";
import * as service from "./dashboard.service.js";

export async function getDashboard(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  return service.getDashboard(teacherId);
}
