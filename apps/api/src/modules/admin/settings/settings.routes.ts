import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../../lib/prisma.js";
import { logAudit } from "../../../lib/audit.js";
import { invalidatePlatformSettingsCache } from "../../../lib/platform-settings.js";

function resolveSettingKey(category: string, key: string): string {
  const prefix = `${category}.`;
  return key.startsWith(prefix) ? key : `${prefix}${key}`;
}

export async function settingsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.get("/", async () => {
    const rows = await prisma.platformSetting.findMany({ orderBy: { category: "asc" } });
    const grouped = rows.reduce<Record<string, Record<string, unknown>>>((acc, row) => {
      if (!acc[row.category]) acc[row.category] = {};
      acc[row.category][row.key] = row.value;
      return acc;
    }, {});
    return { settings: grouped, raw: rows };
  });

  app.put("/", async (request) => {
    const body = z
      .object({
        category: z.string().min(1),
        values: z.record(z.string(), z.any()),
      })
      .parse(request.body);

    const operations = Object.entries(body.values).map(([key, value]) => {
      const settingKey = resolveSettingKey(body.category, key);
      return prisma.platformSetting.upsert({
        where: { key: settingKey },
        update: { value: value as never, category: body.category },
        create: {
          key: settingKey,
          category: body.category,
          value: value as never,
          label: key.includes(".") ? key.split(".").pop() ?? key : key,
        },
      });
    });

    await prisma.$transaction(operations);
    invalidatePlatformSettingsCache();

    await logAudit({
      request,
      action: "settings.updated",
      actorId: request.currentUser!.id,
      targetType: "PlatformSetting",
      targetName: body.category,
    });

    return { ok: true };
  });
}
