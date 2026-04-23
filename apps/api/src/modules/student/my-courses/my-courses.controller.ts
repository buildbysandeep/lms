import type { FastifyRequest } from "fastify";
import * as service from "./my-courses.service.js";

export async function overview(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  return service.getOverview(studentId);
}
