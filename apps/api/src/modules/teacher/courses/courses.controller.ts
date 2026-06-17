import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./courses.service.js";
import { logAudit } from "../../../lib/audit.js";

const filterSchema = z.object({
  filter: z.enum(["all", "published", "drafts"]).default("all"),
});

const createSchema = z.object({
  title: z.string().min(3).max(140),
  subtitle: z.string().max(200).nullable().optional(),
  description: z.string().max(5000).nullable().optional(),
  categoryId: z.string().cuid().nullable().optional(),
  thumbnailUrl: z.string().url().nullable().optional(),
  priceCents: z.number().int().min(0).optional(),
  tagLine: z.string().max(100).nullable().optional(),
});

const updateSchema = createSchema.partial().extend({
  editorStep: z.enum(["BASICS", "CURRICULUM", "PRICING", "REVIEW"]).optional(),
});

export async function list(request: FastifyRequest) {
  const q = filterSchema.parse(request.query ?? {});
  const teacherId = request.currentUser!.teacherProfileId!;
  const [items, summary] = await Promise.all([
    service.listCourses(teacherId, q.filter),
    service.coursesSummary(teacherId),
  ]);
  return { items, summary };
}

export async function create(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const body = createSchema.parse(request.body);
  const course = await service.createCourse(teacherId, body);
  await logAudit({
    request,
    action: "teacher.course.created",
    actorId: request.currentUser!.id,
    targetType: "Course",
    targetId: course.id,
    targetName: course.title,
  });
  return course;
}

export async function get(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.getCourse(id, teacherId);
}

export async function update(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  const body = updateSchema.parse(request.body);
  const course = await service.updateBasics(id, teacherId, body);
  await logAudit({
    request,
    action: "teacher.course.updated",
    actorId: request.currentUser!.id,
    targetType: "Course",
    targetId: course.id,
    targetName: course.title,
  });
  return course;
}

export async function requestDeletion(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  const course = await service.requestCourseDeletion(id, teacherId);
  await logAudit({
    request,
    action: "teacher.course.deletion_requested",
    actorId: request.currentUser!.id,
    targetType: "Course",
    targetId: id,
    targetName: course.title,
  });
  return { course, requested: true };
}

export async function submit(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  const course = await service.submitForReview(id, teacherId);
  await logAudit({
    request,
    action: "teacher.course.submitted_for_review",
    actorId: request.currentUser!.id,
    targetType: "Course",
    targetId: id,
    targetName: course.title,
  });
  return course;
}

export async function publish(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  const { course, requiresReview } = await service.publishCourse(id, teacherId);
  await logAudit({
    request,
    action: requiresReview
      ? "teacher.course.submitted_for_review"
      : "teacher.course.published",
    actorId: request.currentUser!.id,
    targetType: "Course",
    targetId: id,
    targetName: course.title,
  });
  return { ...course, requiresReview };
}

export async function readiness(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const { id } = request.params as { id: string };
  return service.getPublishReadiness(id, teacherId);
}
