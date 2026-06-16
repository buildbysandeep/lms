/**
 * Admin curriculum routes — mounted at /api/admin.
 *
 * Reuses the teacher curriculum SERVICE with a null ownership context so admins
 * can edit any course's modules/lessons (emergency override). The route shapes
 * mirror the teacher endpoints so the admin panel can share builder logic.
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import * as service from "../../teacher/curriculum/curriculum.service.js";

const moduleSchema = z.object({ title: z.string().min(1).max(200) });
const moduleUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  order: z.number().int().min(0).optional(),
});
const lessonTypeEnum = z.enum(["VIDEO", "READING", "QUIZ", "ASSIGNMENT"]);
const lessonCreateSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  lessonType: lessonTypeEnum.optional(),
  durationMins: z.number().int().min(0).max(1440).optional(),
  videoUrl: z.string().url().nullable().optional(),
  videoKey: z.string().max(512).nullable().optional(),
  resourceUrl: z.string().url().nullable().optional(),
  resourceKey: z.string().max(512).nullable().optional(),
  captionsUrl: z.string().url().nullable().optional(),
  captionsKey: z.string().max(512).nullable().optional(),
  isPublished: z.boolean().optional(),
  isPreview: z.boolean().optional(),
  body: z.unknown().optional(),
});
const lessonUpdateSchema = lessonCreateSchema.partial().extend({
  order: z.number().int().min(0).optional(),
});
const reorderSchema = z.object({
  order: z.array(z.object({ id: z.string().cuid(), order: z.number().int().min(0) })),
});
const attachVideoSchema = z.object({ assetId: z.string().min(1).max(64) });

// Admin acts with a null ownership context (bypasses teacher-ownership checks).
const ADMIN = null;

export async function adminCurriculumRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/courses/:courseId/curriculum", (req) => {
    const { courseId } = req.params as { courseId: string };
    return service.getCurriculum(courseId, ADMIN);
  });

  app.post("/courses/:courseId/modules", (req) => {
    const { courseId } = req.params as { courseId: string };
    const body = moduleSchema.parse(req.body);
    return service.addModule(courseId, ADMIN, body);
  });

  app.post("/courses/:courseId/modules/reorder", (req) => {
    const { courseId } = req.params as { courseId: string };
    const body = reorderSchema.parse(req.body);
    return service.reorderModules(courseId, ADMIN, body.order);
  });

  app.patch("/modules/:moduleId", (req) => {
    const { moduleId } = req.params as { moduleId: string };
    const body = moduleUpdateSchema.parse(req.body);
    return service.updateModule(moduleId, ADMIN, body);
  });

  app.delete("/modules/:moduleId", (req) => {
    const { moduleId } = req.params as { moduleId: string };
    return service.deleteModule(moduleId, ADMIN);
  });

  app.post("/modules/:moduleId/lessons", (req) => {
    const { moduleId } = req.params as { moduleId: string };
    const body = lessonCreateSchema.parse(req.body);
    return service.addLesson(moduleId, ADMIN, body);
  });

  app.post("/modules/:moduleId/lessons/reorder", (req) => {
    const { moduleId } = req.params as { moduleId: string };
    const body = reorderSchema.parse(req.body);
    return service.reorderLessons(moduleId, ADMIN, body.order);
  });

  app.patch("/lessons/:lessonId", (req) => {
    const { lessonId } = req.params as { lessonId: string };
    const body = lessonUpdateSchema.parse(req.body);
    return service.updateLesson(lessonId, ADMIN, body);
  });

  app.delete("/lessons/:lessonId", (req) => {
    const { lessonId } = req.params as { lessonId: string };
    return service.deleteLesson(lessonId, ADMIN);
  });

  app.post("/lessons/:lessonId/video", (req) => {
    const { lessonId } = req.params as { lessonId: string };
    const body = attachVideoSchema.parse(req.body);
    return service.attachLessonVideo(lessonId, ADMIN, body.assetId);
  });

  app.get("/lessons/:lessonId/video/status", (req) => {
    const { lessonId } = req.params as { lessonId: string };
    return service.refreshLessonVideo(lessonId, ADMIN);
  });
}
