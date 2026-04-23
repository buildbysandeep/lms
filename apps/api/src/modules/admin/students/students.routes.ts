import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";
import { logAudit } from "../../../lib/audit.js";

const statusFilter = z.enum(["ACTIVE", "PENDING", "SUSPENDED", "INVITED"]).optional();

export async function studentRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async (request) => {
    const query = paginationSchema.extend({ status: statusFilter }).parse(request.query);

    const where: Prisma.UserWhereInput = {
      kind: "STUDENT",
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { email: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        ...paginate(query.page, query.pageSize),
        include: {
          studentProfile: {
            include: { _count: { select: { enrollments: true, purchases: true } } },
          },
        },
      }),
    ]);

    const verificationQueue = await prisma.user.count({
      where: { kind: "STUDENT", status: "PENDING" },
    });

    const acquisitionStart = new Date();
    acquisitionStart.setDate(acquisitionStart.getDate() - 30);
    const monthlyGrowth = await prisma.user.count({
      where: { kind: "STUDENT", createdAt: { gte: acquisitionStart } },
    });

    return {
      ...buildListResponse(
        rows.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          avatarUrl: u.avatarUrl,
          status: u.status,
          enrollmentCount: u.studentProfile?._count.enrollments ?? 0,
          totalSpentCents: u.studentProfile?.totalSpentCents ?? 0,
        })),
        total,
        query,
      ),
      stats: { verificationQueue, monthlyGrowth },
    };
  });

  app.get("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const user = await prisma.user.findFirst({
      where: { id, kind: "STUDENT" },
      include: {
        studentProfile: {
          include: {
            enrollments: {
              include: { course: { include: { category: true } } },
              orderBy: { lastAccessedAt: "desc" },
            },
            purchases: { orderBy: { createdAt: "desc" }, include: { course: true } },
            activities: { orderBy: { createdAt: "desc" }, take: 20 },
          },
        },
      },
    });
    if (!user) throw notFound("Student not found");

    const notes = await prisma.adminNote.findMany({
      where: { targetType: "USER", targetId: user.id },
      orderBy: { createdAt: "desc" },
      include: { author: { select: { name: true, avatarUrl: true } } },
    });

    return { student: user, notes };
  });

  app.post(
    "/:id/notes",
    async (request) => {
      const { id } = z.object({ id: z.string() }).parse(request.params);
      const body = z.object({ body: z.string().min(1) }).parse(request.body);
      const note = await prisma.adminNote.create({
        data: {
          targetType: "USER",
          targetId: id,
          body: body.body,
          authorId: request.currentUser!.id,
        },
        include: { author: { select: { name: true, avatarUrl: true } } },
      });
      await logAudit({
        request,
        action: "student.note.created",
        actorId: request.currentUser!.id,
        targetType: "User",
        targetId: id,
      });
      return { note };
    },
  );

  app.patch("/:id/status", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({ status: z.enum(["ACTIVE", "PENDING", "SUSPENDED"]) })
      .parse(request.body);
    const user = await prisma.user.update({
      where: { id },
      data: { status: body.status },
    });
    await logAudit({
      request,
      action: `student.${body.status.toLowerCase()}`,
      actorId: request.currentUser!.id,
      targetType: "User",
      targetId: user.id,
      targetName: user.email,
    });
    return { user };
  });
}
