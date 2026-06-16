import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./curriculum.service.js";

const moduleSchema = z.object({
  title: z.string().min(1).max(200),
});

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

const lessonUpdateSchema = lessonCreateSchema
  .partial()
  .extend({ order: z.number().int().min(0).optional() });

const reorderSchema = z.object({
  order: z.array(
    z.object({
      id: z.string().cuid(),
      order: z.number().int().min(0),
    }),
  ),
});

export async function getCurriculum(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { courseId } = request.params as { courseId: string };
  return service.getCurriculum(courseId, teacherId);
}

export async function addModule(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { courseId } = request.params as { courseId: string };
  const body = moduleSchema.parse(request.body);
  return service.addModule(courseId, teacherId, body);
}

export async function updateModule(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { moduleId } = request.params as { moduleId: string };
  const body = moduleUpdateSchema.parse(request.body);
  return service.updateModule(moduleId, teacherId, body);
}

export async function deleteModule(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { moduleId } = request.params as { moduleId: string };
  return service.deleteModule(moduleId, teacherId);
}

export async function reorderModules(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { courseId } = request.params as { courseId: string };
  const body = reorderSchema.parse(request.body);
  return service.reorderModules(courseId, teacherId, body.order);
}

export async function addLesson(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { moduleId } = request.params as { moduleId: string };
  const body = lessonCreateSchema.parse(request.body);
  return service.addLesson(moduleId, teacherId, body);
}

export async function updateLesson(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { lessonId } = request.params as { lessonId: string };
  const body = lessonUpdateSchema.parse(request.body);
  return service.updateLesson(lessonId, teacherId, body);
}

export async function deleteLesson(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { lessonId } = request.params as { lessonId: string };
  return service.deleteLesson(lessonId, teacherId);
}

export async function reorderLessons(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { moduleId } = request.params as { moduleId: string };
  const body = reorderSchema.parse(request.body);
  return service.reorderLessons(moduleId, teacherId, body.order);
}

const attachVideoSchema = z.object({ assetId: z.string().min(1).max(64) });

export async function attachLessonVideo(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { lessonId } = request.params as { lessonId: string };
  const body = attachVideoSchema.parse(request.body);
  return service.attachLessonVideo(lessonId, teacherId, body.assetId);
}

export async function refreshLessonVideo(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { lessonId } = request.params as { lessonId: string };
  return service.refreshLessonVideo(lessonId, teacherId);
}

export async function getLessonVideoPreview(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { lessonId } = request.params as { lessonId: string };
  return service.getLessonVideoPreview(lessonId, teacherId);
}

export async function listLessonSubmissions(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { lessonId } = request.params as { lessonId: string };
  return service.listLessonSubmissions(lessonId, teacherId);
}

export async function getLessonResourcePreview(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { lessonId } = request.params as { lessonId: string };
  return service.getLessonResourcePreview(lessonId, teacherId);
}
