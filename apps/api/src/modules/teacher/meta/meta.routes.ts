import type { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma.js";

export async function teacherMetaRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireTeacher);

  app.get("/categories", async () => {
    const cats = await prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, iconName: true, colorHex: true },
    });
    return { items: cats };
  });
}
