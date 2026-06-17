import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../../lib/prisma.js";
import { logAudit } from "../../../lib/audit.js";
import { sendCustomBroadcastEmail } from "../../../lib/email-templates/index.js";

export async function adminEmailRoutes(app: FastifyInstance) {
  app.addHook("onRequest", app.requireAdmin);

  app.post("/broadcast", async (request) => {
    const body = z
      .object({
        audience: z.enum(["students", "teachers", "all"]),
        subject: z.string().min(3).max(200),
        message: z.string().min(10).max(10000),
      })
      .parse(request.body);

    const kinds =
      body.audience === "all"
        ? (["STUDENT", "TEACHER"] as const)
        : body.audience === "students"
          ? (["STUDENT"] as const)
          : (["TEACHER"] as const);

    const users = await prisma.user.findMany({
      where: { kind: { in: [...kinds] }, status: "ACTIVE" },
      select: { email: true, name: true },
      take: 5000,
    });

    let sent = 0;
    for (const user of users) {
      const res = await sendCustomBroadcastEmail({
        to: user.email,
        name: user.name,
        subject: body.subject,
        body: body.message,
      });
      if (res.sent) sent += 1;
    }

    await logAudit({
      request,
      action: "admin.email.broadcast",
      actorId: request.currentUser!.id,
      metadata: { audience: body.audience, subject: body.subject, recipients: users.length, sent },
    });

    return { ok: true, recipients: users.length, sent };
  });
}
