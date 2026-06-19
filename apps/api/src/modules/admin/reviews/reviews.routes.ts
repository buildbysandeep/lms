import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { logAudit } from "../../../lib/audit.js";
import { paginationSchema } from "../../../lib/pagination.js";
import * as service from "./reviews.service.js";

export async function adminReviewsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/reviews", async (request) => {
    const query = paginationSchema
      .extend({
        status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
      })
      .parse(request.query);
    return service.listReviews({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
      search: query.search,
    });
  });

  app.patch("/reviews/:id/status", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({ status: z.enum(["APPROVED", "REJECTED"]) }).parse(request.body);
    const review = await service.moderateReview(id, request.currentUser!.id, body.status);
    await logAudit({
      request,
      action: `review.${body.status.toLowerCase()}`,
      actorId: request.currentUser!.id,
      targetType: "Review",
      targetId: review.id,
      metadata: { courseId: review.courseId, status: body.status },
    });
    return { review };
  });
}
