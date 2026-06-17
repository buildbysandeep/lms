import { z } from "zod";
import type { FastifyInstance } from "fastify";
import { prisma } from "../../../lib/prisma.js";
import { logAudit } from "../../../lib/audit.js";
import { notFound } from "../../../lib/errors.js";
import { safeNotifyTeacher } from "../../../lib/teacher-notifications.js";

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

    if (body.profilePublic === false) {
      safeNotifyTeacher({
        teacherProfileId: teacher.id,
        kind: "PROFILE_HIDDEN",
        title: "Profile hidden",
        body: "Your public instructor profile is no longer visible to students.",
        href: "/profile",
      });
    } else if (body.profilePublic === true) {
      safeNotifyTeacher({
        teacherProfileId: teacher.id,
        kind: "PROFILE_SHOWN",
        title: "Profile visible",
        body: "Your public instructor profile is visible again.",
        href: "/profile",
      });
    }
    if (body.publicDisabled === true) {
      safeNotifyTeacher({
        teacherProfileId: teacher.id,
        kind: "PUBLIC_DISABLED",
        title: "Public listing disabled",
        body: "Your courses are hidden from the public catalog until re-enabled.",
        href: "/profile",
      });
    } else if (body.publicDisabled === false) {
      safeNotifyTeacher({
        teacherProfileId: teacher.id,
        kind: "PUBLIC_ENABLED",
        title: "Public listing enabled",
        body: "Your courses can appear in the public catalog again.",
        href: "/profile",
      });
    }

    return { teacher };
  });

  app.post("/:id/revoke-access", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const existing = await prisma.teacherProfile.findUnique({
      where: { id },
      include: { user: { select: { id: true, status: true } } },
    });
    if (!existing) throw notFound("Teacher not found");

    const [user, teacher] = await prisma.$transaction([
      prisma.user.update({
        where: { id: existing.userId },
        data: { status: "SUSPENDED" },
      }),
      prisma.teacherProfile.update({
        where: { id },
        data: { profilePublic: false, publicDisabled: true },
      }),
    ]);

    await logAudit({
      request,
      action: "teacher.access.revoked",
      actorId: request.currentUser!.id,
      targetType: "TeacherProfile",
      targetId: teacher.id,
      targetName: user.email,
    });

    return { teacher: { ...teacher, user } };
  });

  app.post("/:id/restore-access", async (request) => {
    const { id } = z.object({ id: z.string() }).parse(request.params);
    const existing = await prisma.teacherProfile.findUnique({
      where: { id },
      include: { user: { select: { id: true, status: true } } },
    });
    if (!existing) throw notFound("Teacher not found");

    const [user, teacher] = await prisma.$transaction([
      prisma.user.update({
        where: { id: existing.userId },
        data: { status: "ACTIVE" },
      }),
      prisma.teacherProfile.update({
        where: { id },
        data: { profilePublic: true, publicDisabled: false },
      }),
    ]);

    await logAudit({
      request,
      action: "teacher.access.restored",
      actorId: request.currentUser!.id,
      targetType: "TeacherProfile",
      targetId: teacher.id,
      targetName: user.email,
    });

    safeNotifyTeacher({
      teacherProfileId: teacher.id,
      kind: "ACCESS_RESTORED",
      title: "Account access restored",
      body: "You can sign in again. Your profile and courses are visible on the public site.",
      href: "/dashboard",
    });

    return { teacher: { ...teacher, user } };
  });
}
