import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./marketing.service.js";

const updateSchema = z.object({
  heroCourseId: z.string().cuid().nullable(),
  instructorIds: z.array(z.string().cuid()).max(4),
  reviewIds: z.array(z.string().cuid()).max(3),
});

export async function getHomepage(_request: FastifyRequest) {
  return service.getHomepageCms();
}

export async function updateHomepage(request: FastifyRequest) {
  const body = updateSchema.parse(request.body ?? {});
  return service.updateHomepageCms(body);
}
