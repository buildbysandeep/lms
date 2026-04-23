import type { FastifyInstance } from "fastify";
import dayjs from "dayjs";
import relativeTimePlugin from "dayjs/plugin/relativeTime.js";
import { z } from "zod";

dayjs.extend(relativeTimePlugin);
import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";

export async function auditRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async (request) => {
    const query = paginationSchema
      .extend({
        action: z.string().optional(),
        actor: z.enum(["all", "admins", "users"]).default("all"),
        from: z.string().optional(),
        to: z.string().optional(),
      })
      .parse(request.query);

    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: { contains: query.action, mode: "insensitive" } } : {}),
      ...(query.search
        ? {
            OR: [
              { targetName: { contains: query.search, mode: "insensitive" } },
              { action: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
      ...(query.actor === "admins"
        ? { actor: { kind: "ADMIN" } }
        : query.actor === "users"
          ? { actor: { kind: { in: ["TEACHER", "STUDENT"] } } }
          : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        ...paginate(query.page, query.pageSize),
        include: {
          actor: { select: { id: true, name: true, avatarUrl: true, kind: true } },
        },
      }),
    ]);

    return buildListResponse(
      rows.map((r) => ({
        id: r.id,
        action: r.action,
        targetType: r.targetType,
        targetId: r.targetId,
        targetName: r.targetName,
        ipAddress: r.ipAddress,
        userAgent: r.userAgent,
        metadata: r.metadata,
        createdAt: r.createdAt,
        actor: r.actor
          ? {
              id: r.actor.id,
              name: r.actor.name,
              avatarUrl: r.actor.avatarUrl,
              kind: r.actor.kind,
            }
          : { id: null, name: r.actorLabel ?? "System", avatarUrl: null, kind: "SYSTEM" },
        relativeTime: dayjs(r.createdAt).fromNow(),
      })),
      total,
      query,
    );
  });
}
