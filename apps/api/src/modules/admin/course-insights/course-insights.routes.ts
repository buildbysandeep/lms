import type { FastifyInstance } from "fastify";
import { z } from "zod";
import * as studentsService from "../../teacher/students/students.service.js";
import * as analyticsService from "../../teacher/analytics/analytics.service.js";
import * as announcementsService from "../../teacher/announcements/announcements.service.js";
import * as qnaService from "../../teacher/qna/qna.service.js";

export async function adminCourseInsightsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/courses/:courseId/students", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    const query = z
      .object({
        q: z.string().optional(),
        band: z
          .enum(["accelerated", "on-track", "struggling", "completed", "not-started"])
          .optional(),
        sortBy: z.enum(["lastActive", "progress", "name"]).optional(),
        page: z.coerce.number().int().min(1).optional(),
        pageSize: z.coerce.number().int().min(1).max(100).optional(),
      })
      .parse(request.query ?? {});
    const [items, stats] = await Promise.all([
      studentsService.listStudents(courseId, null, query),
      studentsService.courseStudentStats(courseId, null),
    ]);
    return { ...items, stats };
  });

  app.get("/courses/:courseId/analytics", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    const query = z.object({ range: z.enum(["30d", "6m"]).optional() }).parse(request.query ?? {});
    return analyticsService.getCourseAnalytics(courseId, null, query.range ?? "30d");
  });

  app.get("/courses/:courseId/announcements", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    return announcementsService.listAnnouncements(courseId, null);
  });

  app.get("/courses/:courseId/qna", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    const query = z
      .object({ status: z.enum(["OPEN", "ANSWERED", "LOCKED"]).optional() })
      .parse(request.query ?? {});
    return qnaService.listCourseThreads(courseId, null, query);
  });
}
