import type { FastifyRequest } from "fastify";
import * as service from "./course-home.service.js";

export async function getHome(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  return service.getCourseHome(studentId, id);
}
