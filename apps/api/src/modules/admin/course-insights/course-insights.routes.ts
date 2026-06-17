import type { FastifyInstance } from "fastify";
import { z } from "zod";
import * as studentsService from "../../teacher/students/students.service.js";
import * as analyticsService from "../../teacher/analytics/analytics.service.js";
import * as announcementsService from "../../teacher/announcements/announcements.service.js";
import * as qnaService from "../../teacher/qna/qna.service.js";
import * as reviewsService from "../../teacher/reviews/reviews.service.js";

const announcementBody = z.object({
  title: z.string().min(2).max(200),
  body: z.string().min(1).max(5000),
  status: z.enum(["DRAFT", "SCHEDULED", "SENT"]).default("DRAFT"),
  scheduledAt: z.string().datetime().nullable().optional(),
});

const announcementUpdate = announcementBody.partial();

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

  app.post("/courses/:courseId/announcements", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    const body = announcementBody.parse(request.body);
    return announcementsService.createAnnouncement(
      courseId,
      null,
      request.currentUser!.id,
      body,
    );
  });

  app.get("/course-announcements/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    return announcementsService.getAnnouncementDetail(id, null);
  });

  app.patch("/course-announcements/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = announcementUpdate.parse(request.body);
    return announcementsService.updateAnnouncement(id, null, body);
  });

  app.delete("/course-announcements/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    return announcementsService.deleteAnnouncement(id, null);
  });

  app.post("/course-announcements/:id/send", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    return announcementsService.sendAnnouncement(id, null);
  });

  app.get("/courses/:courseId/qna", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    const query = z
      .object({ status: z.enum(["OPEN", "ANSWERED", "LOCKED"]).optional() })
      .parse(request.query ?? {});
    return qnaService.listCourseThreads(courseId, null, query);
  });

  app.get("/courses/:courseId/qna/threads/:threadId", async (request) => {
    const { threadId } = z
      .object({ courseId: z.string(), threadId: z.string() })
      .parse(request.params);
    return qnaService.getThread(threadId, null);
  });

  app.post("/courses/:courseId/qna/threads/:threadId/reply", async (request) => {
    const { threadId } = z
      .object({ courseId: z.string(), threadId: z.string() })
      .parse(request.params);
    const body = z.object({ body: z.string().min(1).max(5000) }).parse(request.body);
    return qnaService.reply(threadId, null, request.currentUser!.id, body.body);
  });

  app.post("/courses/:courseId/qna/threads/:threadId/mark-answered", async (request) => {
    const { threadId } = z
      .object({ courseId: z.string(), threadId: z.string() })
      .parse(request.params);
    return qnaService.markAnswered(threadId, null);
  });

  app.get("/courses/:courseId/reviews", async (request) => {
    const { courseId } = z.object({ courseId: z.string() }).parse(request.params);
    const query = z
      .object({
        status: z.enum(["all", "unanswered", "five-star"]).optional(),
        sortBy: z.enum(["newest", "oldest"]).optional(),
      })
      .parse(request.query ?? {});
    return reviewsService.listReviews(courseId, null, {
      status: query.status ?? "all",
      sortBy: query.sortBy,
    });
  });

  app.post("/reviews/:id/respond", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({ body: z.string().min(1).max(5000) }).parse(request.body);
    return reviewsService.respondToReview(id, null, body.body);
  });

  app.delete("/reviews/:id/respond", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    return reviewsService.clearResponse(id, null);
  });
}
