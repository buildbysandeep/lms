import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { logAudit } from "../../../lib/audit.js";
import * as service from "./reviews.service.js";

export async function adminReviewsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/courses/:courseId/reviews", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    const query = z
      .object({
        status: z.enum(["all", "PENDING", "APPROVED", "REJECTED"]).optional(),
        sortBy: z.enum(["newest", "oldest"]).optional(),
      })
      .parse(request.query ?? {});
    return service.listCourseReviews(courseId, {
      status: query.status ?? "all",
      sortBy: query.sortBy,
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
