import { z } from "zod";
import type { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma.js";
import { logAudit } from "../../../lib/audit.js";

const moderationBodySchema = z.object({
  profilePublic: z.boolean().optional(),
  publicDisabled: z.boolean().optional(),
});

export async function registerTeacherModerationRoutes(app: FastifyInstance) {
  app.patch("/:id/moderation", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const body = moderationBodySchema.parse(request.body);

    if (body.profilePublic === undefined && body.publicDisabled === undefined) {
      return { teacher: await prisma.teacherProfile.findUniqueOrThrow({ where: { id } }) };
    }

    const teacher = await prisma.teacherProfile.update({
      where: { id },
      data: {
        ...(body.profilePublic !== undefined ? { profilePublic: body.profilePublic } : {}),
        ...(body.publicDisabled !== undefined ? { publicDisabled: body.publicDisabled } : {}),
      },
    });

    const actions: string[] = [];
    if (body.profilePublic !== undefined) {
      actions.push(body.profilePublic ? "profile.shown" : "profile.hidden");
    }
    if (body.publicDisabled !== undefined) {
      actions.push(body.publicDisabled ? "public.disabled" : "public.enabled");
    }

    await logAudit({
      request,
      action: `teacher.moderation.${actions.join(".")}`,
      actorId: request.currentUser!.id,
      targetType: "TeacherProfile",
      targetId: teacher.id,
      metadata: body,
    });

    return { teacher };
  });
}
