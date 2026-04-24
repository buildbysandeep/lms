import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../../lib/prisma.js";

const querySchema = z.object({
  q: z.string().min(1),
});

export async function adminSearchRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async (request) => {
    const { q } = querySchema.parse(request.query);
    const term = q.trim();
    const take = 8;

    const [students, teachers, courses] = await Promise.all([
      prisma.user.findMany({
        where: {
          kind: "STUDENT",
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { email: { contains: term, mode: "insensitive" } },
          ],
        },
        take,
        select: { id: true, name: true, email: true, avatarUrl: true },
      }),
      prisma.user.findMany({
        where: {
          kind: "TEACHER",
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { email: { contains: term, mode: "insensitive" } },
          ],
        },
        take,
        select: { id: true, name: true, email: true, avatarUrl: true },
      }),
      prisma.course.findMany({
        where: {
          OR: [
            { title: { contains: term, mode: "insensitive" } },
            { slug: { contains: term, mode: "insensitive" } },
          ],
        },
        take,
        select: { id: true, title: true, slug: true, status: true },
      }),
    ]);

    return {
      students: students.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        avatarUrl: s.avatarUrl,
        href: `/students/${s.id}`,
      })),
      teachers: teachers.map((t) => ({
        id: t.id,
        name: t.name,
        email: t.email,
        avatarUrl: t.avatarUrl,
        href: `/teachers/${t.id}`,
      })),
      courses: courses.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        status: c.status,
        href: `/courses?search=${encodeURIComponent(c.title)}`,
      })),
    };
  });
}
