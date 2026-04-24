import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./catalog.service.js";

const listQuery = z.object({
  q: z.string().optional(),
  category: z.union([z.string(), z.array(z.string())]).optional(),
  level: z.union([z.string(), z.array(z.string())]).optional(),
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  sort: z.enum(["featured", "newest", "rating", "price_asc", "price_desc"]).optional(),
  page: z.coerce.number().optional(),
  pageSize: z.coerce.number().optional(),
});

function toArr(v: string | string[] | undefined) {
  if (!v) return undefined;
  return Array.isArray(v) ? v : [v];
}

export async function listCategories() {
  return { categories: await service.listCategories() };
}

export async function listCourses(request: FastifyRequest) {
  const q = listQuery.parse(request.query ?? {});
  const studentId = request.currentUser?.studentProfileId;
  return service.listCourses(
    {
      q: q.q,
      categorySlugs: toArr(q.category),
      levels: toArr(q.level),
      priceMin: q.priceMin,
      priceMax: q.priceMax,
      sort: q.sort,
      page: q.page,
      pageSize: q.pageSize,
    },
    studentId,
  );
}

export async function getCourseBySlug(request: FastifyRequest) {
  const { slug } = request.params as { slug: string };
  const studentId = request.currentUser?.studentProfileId;
  return service.getCourseBySlug(slug, studentId);
}

export async function enroll(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  const result = await service.enroll(studentId, id);
  if (result.kind === "checkout") {
    return { paymentRequired: true, paymentUrl: result.paymentUrl };
  }
  return { enrollment: result.enrollment };
}
