import type { FastifyInstance } from "fastify";
import dayjs from "dayjs";
import { z } from "zod";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";
import { logAudit } from "../../../lib/audit.js";
import { safeNotifyTeacher } from "../../../lib/teacher-notifications.js";

export async function approvalRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async (request) => {
    const query = paginationSchema.parse(request.query);

    const [total, rows, oldest] = await Promise.all([
      prisma.course.count({ where: { status: "PENDING_REVIEW" } }),
      prisma.course.findMany({
        where: { status: "PENDING_REVIEW" },
        orderBy: { submittedAt: "asc" },
        ...paginate(query.page, query.pageSize),
        include: {
          instructor: { include: { user: true } },
          category: true,
        },
      }),
      prisma.course.findFirst({
        where: { status: "PENDING_REVIEW" },
        orderBy: { submittedAt: "asc" },
      }),
    ]);

    const avgTurnaround = await prisma.course.findMany({
      where: { status: "PUBLISHED", submittedAt: { not: null }, reviewedAt: { not: null } },
      select: { submittedAt: true, reviewedAt: true },
      take: 50,
      orderBy: { reviewedAt: "desc" },
    });

    const turnaroundHours =
      avgTurnaround.length === 0
        ? 0
        : avgTurnaround.reduce((sum, c) => {
            const diff = dayjs(c.reviewedAt!).diff(c.submittedAt!, "hour");
            return sum + diff;
          }, 0) / avgTurnaround.length;

    const overdue = oldest && dayjs().diff(oldest.submittedAt ?? oldest.createdAt, "hour") > 48 ? 1 : 0;

    return {
      ...buildListResponse(
        rows.map((course) => {
          const submitted = course.submittedAt ?? course.createdAt;
          const urgent = dayjs().diff(submitted, "hour") > 48;
          return {
            id: course.id,
            title: course.title,
            iconName: course.iconName,
            totalModules: course.totalModules,
            totalHours: course.totalHours,
            submittedAt: submitted,
            category: course.category ? { id: course.category.id, name: course.category.name } : null,
            instructor: {
              name: course.instructor.user.name,
              avatarUrl: course.instructor.user.avatarUrl,
              contributorTier: course.instructor.contributorTier,
            },
            priority: urgent ? "URGENT" : course.priority,
          };
        }),
        total,
        query,
      ),
      insights: {
        avgTurnaroundDays: Number((turnaroundHours / 24).toFixed(1)),
        slaTargetDays: 2,
        overdueCount: overdue,
      },
    };
  });

  app.post("/:id/approve", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) throw notFound("Course not found");
    const updated = await prisma.course.update({
      where: { id },
      data: { status: "PUBLISHED", reviewedAt: new Date() },
    });
    await logAudit({
      request,
      action: "course.approved",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: updated.id,
      targetName: updated.title,
    });
    safeNotifyTeacher({
      teacherProfileId: course.instructorId,
      kind: "COURSE_PUBLISHED",
      title: "Course published",
      body: `“${updated.title}” was approved and is now live.`,
      href: `/courses/${updated.id}`,
      metadata: { courseId: updated.id },
    });
    return { course: updated };
  });

  app.post("/:id/reject", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({ reason: z.string().optional() }).parse(request.body ?? {});
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) throw notFound("Course not found");
    const updated = await prisma.course.update({
      where: { id },
      data: { status: "REJECTED", reviewedAt: new Date() },
    });
    await logAudit({
      request,
      action: "course.rejected",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: updated.id,
      targetName: updated.title,
      metadata: body.reason ? { reason: body.reason } : undefined,
    });
    safeNotifyTeacher({
      teacherProfileId: course.instructorId,
      kind: "COURSE_REJECTED",
      title: "Course not approved",
      body: body.reason
        ? `“${updated.title}” was not approved: ${body.reason}`
        : `“${updated.title}” was not approved.`,
      href: `/courses/${updated.id}`,
      metadata: { courseId: updated.id, reason: body.reason ?? null },
    });
    return { course: updated };
  });

  app.get("/deletions", async (request) => {
    const query = paginationSchema.parse(request.query);

    const where = { deletionRequestedAt: { not: null } };
    const [total, rows] = await Promise.all([
      prisma.course.count({ where }),
      prisma.course.findMany({
        where,
        orderBy: { deletionRequestedAt: "asc" },
        ...paginate(query.page, query.pageSize),
        include: {
          instructor: { include: { user: { select: { name: true, avatarUrl: true, email: true } } } },
          category: true,
          _count: { select: { enrollments: true } },
        },
      }),
    ]);

    return buildListResponse(
      rows.map((course) => ({
        id: course.id,
        title: course.title,
        status: course.status,
        deletionRequestedAt: course.deletionRequestedAt,
        totalStudents: course._count.enrollments,
        category: course.category ? { id: course.category.id, name: course.category.name } : null,
        instructor: {
          name: course.instructor.user.name,
          email: course.instructor.user.email,
          avatarUrl: course.instructor.user.avatarUrl,
        },
      })),
      total,
      query,
    );
  });

  app.post("/deletions/:id/approve", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) throw notFound("Course not found");
    if (!course.deletionRequestedAt) throw notFound("No deletion request for this course");
    const updated = await prisma.course.update({
      where: { id },
      data: {
        status: "ARCHIVED",
        archivedAt: new Date(),
        isFeatured: false,
        deletionRequestedAt: null,
      },
    });
    await logAudit({
      request,
      action: "course.deletion_approved",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: id,
      targetName: course.title,
      metadata: { archived: true },
    });
    return { course: updated, archived: true };
  });

  app.post("/deletions/:id/reject", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({ reason: z.string().optional() }).parse(request.body ?? {});
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) throw notFound("Course not found");
    if (!course.deletionRequestedAt) throw notFound("No deletion request for this course");
    const updated = await prisma.course.update({
      where: { id },
      data: { deletionRequestedAt: null },
    });
    await logAudit({
      request,
      action: "course.deletion_rejected",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: id,
      targetName: course.title,
      metadata: body.reason ? { reason: body.reason } : undefined,
    });
    return { course: updated };
  });
}
