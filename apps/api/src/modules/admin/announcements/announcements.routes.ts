import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";
import { logAudit } from "../../../lib/audit.js";

export async function announcementRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async (request) => {
    const query = paginationSchema
      .extend({
        status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).optional(),
      })
      .parse(request.query);

    const where: Prisma.AnnouncementWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: "insensitive" } },
              { content: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, rows, stats] = await Promise.all([
      prisma.announcement.count({ where }),
      prisma.announcement.findMany({
        where,
        orderBy: { createdAt: "desc" },
        ...paginate(query.page, query.pageSize),
      }),
      prisma.announcement.aggregate({
        _count: true,
        _sum: { opens: true, clicks: true },
        where: { status: "PUBLISHED" },
      }),
    ]);

    const avgReadRate =
      stats._sum.opens && stats._sum.clicks
        ? Math.min(100, Math.round(((stats._sum.clicks ?? 0) / Math.max(stats._sum.opens ?? 1, 1)) * 100))
        : 0;

    return {
      ...buildListResponse(rows, total, query),
      stats: {
        totalSent: stats._count,
        avgReadRate,
      },
    };
  });

  app.post("/", async (request) => {
    const body = z
      .object({
        title: z.string().min(2),
        content: z.string().min(1),
        audience: z.enum(["ALL", "STUDENTS", "TEACHERS"]).default("ALL"),
        priority: z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]).default("NORMAL"),
        status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).default("PUBLISHED"),
        scheduledAt: z.string().datetime().optional(),
      })
      .parse(request.body);

    const announcement = await prisma.announcement.create({
      data: {
        title: body.title,
        content: body.content,
        audience: body.audience,
        priority: body.priority,
        status: body.status,
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
        publishedAt: body.status === "PUBLISHED" ? new Date() : null,
        authorId: request.currentUser!.id,
      },
    });

    await logAudit({
      request,
      action: `announcement.${body.status.toLowerCase()}`,
      actorId: request.currentUser!.id,
      targetType: "Announcement",
      targetId: announcement.id,
      targetName: announcement.title,
    });

    return { announcement };
  });

  app.patch("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        title: z.string().optional(),
        content: z.string().optional(),
        audience: z.enum(["ALL", "STUDENTS", "TEACHERS"]).optional(),
        priority: z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]).optional(),
        status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).optional(),
        scheduledAt: z.string().datetime().nullable().optional(),
      })
      .parse(request.body);

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) throw notFound("Announcement not found");

    const announcement = await prisma.announcement.update({
      where: { id },
      data: {
        ...body,
        scheduledAt:
          body.scheduledAt === undefined
            ? undefined
            : body.scheduledAt
              ? new Date(body.scheduledAt)
              : null,
        publishedAt: body.status === "PUBLISHED" ? new Date() : undefined,
        archivedAt: body.status === "ARCHIVED" ? new Date() : undefined,
      },
    });

    await logAudit({
      request,
      action: "announcement.updated",
      actorId: request.currentUser!.id,
      targetType: "Announcement",
      targetId: announcement.id,
      targetName: announcement.title,
    });

    return { announcement };
  });

  app.delete("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    await prisma.announcement.delete({ where: { id } });
    await logAudit({
      request,
      action: "announcement.deleted",
      actorId: request.currentUser!.id,
      targetType: "Announcement",
      targetId: id,
    });
    return { ok: true };
  });
}
