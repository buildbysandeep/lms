import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { logAudit } from "../../../lib/audit.js";

export async function roleRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async () => {
    const [roles, permissions] = await Promise.all([
      prisma.role.findMany({
        orderBy: { createdAt: "asc" },
        include: {
          rolePermissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
      }),
      prisma.permission.findMany({ orderBy: { category: "asc" } }),
    ]);

    return {
      roles: roles.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        description: r.description,
        color: r.color,
        iconName: r.iconName,
        isSystem: r.isSystem,
        userCount: r._count.users,
        permissionKeys: r.rolePermissions.filter((p) => p.granted).map((p) => p.permission.key),
      })),
      permissions,
    };
  });

  app.post("/", async (request) => {
    const body = z
      .object({
        name: z.string().min(2),
        slug: z.string().min(2),
        description: z.string().optional(),
        color: z.string().optional(),
        iconName: z.string().optional(),
      })
      .parse(request.body);
    const role = await prisma.role.create({ data: { ...body, isSystem: false } });
    await logAudit({
      request,
      action: "role.created",
      actorId: request.currentUser!.id,
      targetType: "Role",
      targetId: role.id,
      targetName: role.name,
    });
    return { role };
  });

  app.put("/:id/permissions", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = z
      .object({ permissionKeys: z.array(z.string()) })
      .parse(request.body);

    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw notFound("Role not found");

    const permissions = await prisma.permission.findMany({
      where: { key: { in: body.permissionKeys } },
    });

    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      prisma.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId: id, permissionId: p.id, granted: true })),
        skipDuplicates: true,
      }),
    ]);

    await logAudit({
      request,
      action: "role.permissions.updated",
      actorId: request.currentUser!.id,
      targetType: "Role",
      targetId: id,
      targetName: role.name,
      metadata: { permissions: body.permissionKeys },
    });

    return { ok: true };
  });
}
