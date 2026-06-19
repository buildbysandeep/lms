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
        status: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "HIDDEN", "REJECTED", "ARCHIVED"]).optional(),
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
          deletionRequestedAt: course.deletionRequestedAt,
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
        pendingDeletion: await prisma.course.count({ where: { deletionRequestedAt: { not: null } } }),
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

  // Admin can edit any course's details — including price (emergency override).
  app.patch("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        title: z.string().min(3).max(140).optional(),
        subtitle: z.string().max(200).nullable().optional(),
        description: z.string().max(5000).nullable().optional(),
        tagLine: z.string().max(100).nullable().optional(),
        categoryId: z.string().cuid().nullable().optional(),
        thumbnailUrl: z.string().url().nullable().optional(),
        priceCents: z.number().int().min(0).max(100_000_00).optional(),
        learningOutcomes: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
      })
      .parse(request.body ?? {});

    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) throw notFound("Course not found");

    const learningOutcomes =
      body.learningOutcomes !== undefined
        ? body.learningOutcomes.filter((item) => item.trim().length > 0).slice(0, 8)
        : undefined;

    const course = await prisma.course.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.subtitle !== undefined && { subtitle: body.subtitle }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.tagLine !== undefined && { tagLine: body.tagLine }),
        ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
        ...(body.thumbnailUrl !== undefined && { thumbnailUrl: body.thumbnailUrl }),
        ...(body.priceCents !== undefined && { priceCents: body.priceCents }),
        ...(learningOutcomes !== undefined && { learningOutcomes }),
        lastContentEditAt: new Date(),
      },
    });
    await logAudit({
      request,
      action: "course.edited",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: course.id,
      targetName: course.title,
      metadata: body.priceCents !== undefined ? { priceCents: body.priceCents } : undefined,
    });
    return { course };
  });

  app.patch("/:id/status", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        status: z.enum(["DRAFT", "PENDING_REVIEW", "PUBLISHED", "HIDDEN", "REJECTED", "ARCHIVED"]),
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

  app.post("/:id/archive", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) throw notFound("Course not found");
    const course = await prisma.course.update({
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
      action: "course.archived",
      actorId: request.currentUser!.id,
      targetType: "Course",
      targetId: course.id,
      targetName: course.title,
    });
    return { course };
  });

  app.post("/:id/unarchive", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) throw notFound("Course not found");
    if (existing.status !== "ARCHIVED") throw notFound("Course is not archived");
    const course = await prisma.course.update({
      where: { id },
      data: { status: "DRAFT", archivedAt: null },
    });
    await logAudit({
      request,
      action: "course.unarchived",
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
