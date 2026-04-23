import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { logAudit } from "../../../lib/audit.js";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");

export async function categoryRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async () => {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { courses: true } },
        courses: {
          select: { _count: { select: { enrollments: true } } },
        },
      },
    });

    const totalCategories = categories.length;
    const activeCourses = categories.reduce((sum, c) => sum + c._count.courses, 0);
    const totalStudents = categories.reduce(
      (sum, c) => sum + c.courses.reduce((s, crs) => s + crs._count.enrollments, 0),
      0,
    );

    return {
      items: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        iconName: c.iconName,
        imageUrl: c.imageUrl,
        colorHex: c.colorHex,
        trending: c.trending,
        courseCount: c._count.courses,
        studentCount: c.courses.reduce((s, crs) => s + crs._count.enrollments, 0),
      })),
      stats: {
        totalCategories,
        activeCourses,
        totalStudents,
      },
    };
  });

  app.post("/", async (request) => {
    const body = z
      .object({
        name: z.string().min(2),
        description: z.string().optional(),
        iconName: z.string().optional(),
        imageUrl: z.string().optional(),
        colorHex: z.string().optional(),
      })
      .parse(request.body);
    const category = await prisma.category.create({
      data: { ...body, slug: slugify(body.name) },
    });
    await logAudit({
      request,
      action: "category.created",
      actorId: request.currentUser!.id,
      targetType: "Category",
      targetId: category.id,
      targetName: category.name,
    });
    return { category };
  });

  app.patch("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({
        name: z.string().optional(),
        description: z.string().optional(),
        iconName: z.string().optional(),
        imageUrl: z.string().optional(),
        colorHex: z.string().optional(),
        trending: z.boolean().optional(),
      })
      .parse(request.body);
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw notFound("Category not found");
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...body,
        ...(body.name ? { slug: slugify(body.name) } : {}),
      },
    });
    await logAudit({
      request,
      action: "category.updated",
      actorId: request.currentUser!.id,
      targetType: "Category",
      targetId: category.id,
      targetName: category.name,
    });
    return { category };
  });

  app.delete("/:id", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw notFound("Category not found");
    await prisma.category.delete({ where: { id } });
    await logAudit({
      request,
      action: "category.deleted",
      actorId: request.currentUser!.id,
      targetType: "Category",
      targetId: id,
      targetName: existing.name,
    });
    return { ok: true };
  });
}
