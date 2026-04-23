import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./analytics.service.js";

const schema = z.object({
  range: z.enum(["30d", "6m"]).default("30d"),
});

export async function get(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { courseId } = request.params as { courseId: string };
  const q = schema.parse(request.query ?? {});
  return service.getCourseAnalytics(courseId, teacherId, q.range);
}
