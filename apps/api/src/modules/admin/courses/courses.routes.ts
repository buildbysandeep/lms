import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";
import { logAudit } from "../../../lib/audit.js";

export async function courseRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async (request) => {
    const query = paginationSchema
      .extend({
        status: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "HIDDEN", "REJECTED"]).optional(),
        categoryId: z.string().optional(),
        compliance: z.enum(["OK", "FLAGGED", "REVIEW"]).optional(),
      })
      .parse(request.query);

    const where: Prisma.CourseWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.compliance ? { compliance: query.compliance } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: "insensitive" } },
              { description: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, rows, totals] = await Promise.all([
      prisma.course.count({ where }),
      prisma.course.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        ...paginate(query.page, query.pageSize),
        include: {
          category: true,
          instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
          _count: { select: { enrollments: true, flags: true } },
        },
      }),
      prisma.course.groupBy({
        by: ["status"],
        _count: true,
      }),
    ]);

    const summary = totals.reduce(
      (acc, row) => ({
        ...acc,
        [row.status]: row._count,
      }),
      {} as Record<string, number>,
    );

    return {
      ...buildListResponse(
        rows.map((course) => ({
          id: course.id,
          title: course.title,
          slug: course.slug,
          thumbnailUrl: course.thumbnailUrl,
          iconName: course.iconName,
          status: course.status,
          priority: course.priority,
          compliance: course.compliance,
          isFeatured: course.isFeatured,
          totalModules: course.totalModules,
          totalHours: course.totalHours,
          totalStudents: course._count.enrollments,
          flagsCount: course._count.flags,
          category: course.category ? { id: course.category.id, name: course.category.name } : null,
          instructor: {
            id: course.instructor.id,
            name: course.instructor.user.name,
            avatarUrl: course.instructor.user.avatarUrl,
          },
          submittedAt: course.submittedAt,
          updatedAt: course.updatedAt,
        })),
        total,
        query,
      ),
      summary: {
        published: summary.PUBLISHED ?? 0,
        featured: await prisma.course.count({ where: { isFeatured: true } }),
        flagged: await prisma.course.count({ where: { compliance: "FLAGGED" } }),
        pendingUpdate: summary.PENDING_REVIEW ?? 0,
      },
    };
  });

  app.get("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        instructor: { include: { user: true } },
        category: true,
        modules: { include: { lessons: true }, orderBy: { order: "asc" } },
        flags: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!course) throw notFound("Course not found");
    return { course };
  });

  app.patch("/:id/status", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        status: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "HIDDEN", "REJECTED"]),
      })
      .parse(request.body);
    const course = await prisma.course.update({
      where: { id },
      data: { status: body.status, reviewedAt: new Date() },
    });
    await logAudit({
      request,
      action: `course.${body.status.toLowerCase()}`,
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: course.id,
      targetName: course.title,
    });
    return { course };
  });

  app.patch("/:id/feature", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({ featured: z.boolean() }).parse(request.body);
    const course = await prisma.course.update({
      where: { id },
      data: { isFeatured: body.featured },
    });
    await logAudit({
      request,
      action: body.featured ? "course.featured" : "course.unfeatured",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: course.id,
      targetName: course.title,
    });
    return { course };
  });

  app.delete("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) throw notFound("Course not found");
    await prisma.course.delete({ where: { id } });
    await logAudit({
      request,
      action: "course.deleted",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: id,
      targetName: existing.title,
    });
    return { ok: true };
  });
}
