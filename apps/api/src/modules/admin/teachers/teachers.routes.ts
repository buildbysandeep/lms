import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { ensureTeacherSlug } from "../../../lib/teacher-slug.js";
import { buildListResponse, paginate, paginationSchema } from "../../../lib/pagination.js";
import { logAudit } from "../../../lib/audit.js";
import { safeNotifyTeacher } from "../../../lib/teacher-notifications.js";
import { registerTeacherModerationRoutes } from "./teachers.moderation.js";

export async function teacherRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  await registerTeacherModerationRoutes(app);

  app.get("/", async (request) => {
    const query = paginationSchema
      .extend({
        verification: z.enum(["VERIFIED", "PENDING", "REJECTED"]).optional(),
        earningsBracket: z.enum(["low", "mid", "high"]).optional(),
        sort: z.enum(["earnings", "activity", "courses"]).default("earnings"),
      })
      .parse(request.query);

    const where: Prisma.TeacherProfileWhereInput = {
      ...(query.verification ? { verificationStatus: query.verification } : {}),
      ...(query.earningsBracket === "low"
        ? { totalEarningsCents: { lt: 100_000 } }
        : query.earningsBracket === "mid"
          ? { totalEarningsCents: { gte: 100_000, lt: 1_000_000 } }
          : query.earningsBracket === "high"
            ? { totalEarningsCents: { gte: 1_000_000 } }
            : {}),
      ...(query.search
        ? {
            user: {
              OR: [
                { name: { contains: query.search, mode: "insensitive" } },
                { email: { contains: query.search, mode: "insensitive" } },
              ],
            },
          }
        : {}),
    };

    const orderBy: Prisma.TeacherProfileOrderByWithRelationInput =
      query.sort === "earnings"
        ? { totalEarningsCents: "desc" }
        : query.sort === "courses"
          ? { courses: { _count: "desc" } }
          : { user: { lastLoginAt: "desc" } };

    const [total, rows] = await Promise.all([
      prisma.teacherProfile.count({ where }),
      prisma.teacherProfile.findMany({
        where,
        orderBy,
        ...paginate(query.page, query.pageSize),
        include: {
          user: true,
          _count: { select: { courses: true } },
        },
      }),
    ]);

    return buildListResponse(
      rows.map((t) => ({
        id: t.id,
        userId: t.userId,
        name: t.user.name,
        email: t.user.email,
        avatarUrl: t.user.avatarUrl,
        verificationStatus: t.verificationStatus,
        courseCount: t._count.courses,
        sharePercent: t.sharePercent,
        totalEarningsCents: t.totalEarningsCents,
        monthlyGrowthPct: t.monthlyGrowthPct,
      })),
      total,
      query,
    );
  });

  app.get("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id },
      include: {
        user: true,
        courses: {
          include: { category: true, _count: { select: { enrollments: true, reviews: true } } },
          orderBy: { createdAt: "desc" },
        },
        payouts: { orderBy: { requestedAt: "desc" } },
      },
    });
    if (!teacher) throw notFound("Teacher not found");
    const slug =
      teacher.slug ?? (await ensureTeacherSlug(teacher.id, teacher.user.name));
    return { teacher: { ...teacher, slug } };
  });

  app.patch("/:id/verification", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({ status: z.enum(["VERIFIED", "PENDING", "REJECTED"]) })
      .parse(request.body);
    const teacher = await prisma.teacherProfile.update({
      where: { id },
      data: { verificationStatus: body.status },
    });
    await logAudit({
      request,
      action: `teacher.verification.${body.status.toLowerCase()}`,
      actorId: request.currentUser!.id,
      targetType: "TeacherProfile",
      targetId: teacher.id,
    });
    if (body.status === "VERIFIED") {
      safeNotifyTeacher({
        teacherProfileId: teacher.id,
        kind: "VERIFICATION_VERIFIED",
        title: "Account verified",
        body: "Your instructor account has been verified. You can now publish courses.",
        href: "/profile",
      });
    } else if (body.status === "PENDING" || body.status === "REJECTED") {
      safeNotifyTeacher({
        teacherProfileId: teacher.id,
        kind: "VERIFICATION_REVOKED",
        title: "Verification updated",
        body:
          body.status === "REJECTED"
            ? "Your instructor verification was rejected."
            : "Your verified badge has been removed.",
        href: "/profile",
      });
    }
    return { teacher };
  });

  app.patch("/:id/share", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z.object({ sharePercent: z.number().int().min(0).max(100) }).parse(request.body);
    const teacher = await prisma.teacherProfile.update({
      where: { id },
      data: { sharePercent: body.sharePercent },
    });
    await logAudit({
      request,
      action: "teacher.share.updated",
      actorId: request.currentUser!.id,
      targetType: "TeacherProfile",
      targetId: teacher.id,
      metadata: { sharePercent: body.sharePercent },
    });
    return { teacher };
  });
}
