import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./purchases.service.js";

const listQuery = z.object({
  q: z.string().optional(),
  status: z.enum(["COMPLETED", "REFUNDED", "FAILED", "PENDING"]).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().optional(),
  pageSize: z.coerce.number().optional(),
});

export async function list(request: FastifyRequest) {
  const q = listQuery.parse(request.query ?? {});
  const studentId = request.currentUser!.studentProfileId!;
  return service.list(studentId, q);
}
