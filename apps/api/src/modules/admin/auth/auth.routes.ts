import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { verifySync } from "otplib";
import { prisma } from "../../../lib/prisma.js";
import { unauthorized } from "../../../lib/errors.js";
import { logAudit } from "../../../lib/audit.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function authRoutes(app: FastifyInstance) {
  app.post("/login", async (request, reply) => {
    const body = loginSchema.parse(request.body);

    const user = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
      include: { role: true },
    });

    if (!user || !user.passwordHash) throw unauthorized("Invalid credentials");
    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) throw unauthorized("Invalid credentials");
    if (user.status === "SUSPENDED") throw unauthorized("Account suspended");
    if (user.kind !== "ADMIN") throw unauthorized("Not an admin account");

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      const tempToken = app.jwt.sign(
        {
          sub: user.id,
          kind: user.kind,
          roleSlug: user.role?.slug ?? null,
          pending2fa: true,
        },
        { expiresIn: "5m" },
      );
      return reply.send({ twoFactorRequired: true, tempToken });
    }

    const token = app.jwt.sign({
      sub: user.id,
      kind: user.kind,
      roleSlug: user.role?.slug ?? null,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await logAudit({
      request,
      action: "auth.login",
      actorId: user.id,
      actorLabel: user.name,
      targetType: "User",
      targetId: user.id,
      targetName: user.email,
    });

    reply.send({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        kind: user.kind,
        role: user.role
          ? { slug: user.role.slug, name: user.role.name }
          : null,
      },
    });
  });

  const twoFaSchema = z.object({
    tempToken: z.string().min(1),
    code: z.string().min(6).max(10),
  });

  app.post("/login/2fa", async (request, reply) => {
    const body = twoFaSchema.parse(request.body);
    let decoded: { sub: string; pending2fa?: boolean; kind: string; roleSlug?: string | null };
    try {
      decoded = (await app.jwt.verify(body.tempToken)) as typeof decoded;
    } catch {
      throw unauthorized("Invalid or expired login session");
    }
    if (!decoded.pending2fa) throw unauthorized("Invalid login session");

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: { role: true },
    });
    if (!user || user.kind !== "ADMIN" || !user.twoFactorSecret) throw unauthorized();

    const totpResult = verifySync({ token: body.code, secret: user.twoFactorSecret });
    if (!totpResult.valid) throw unauthorized("Invalid authentication code");

    const token = app.jwt.sign({
      sub: user.id,
      kind: user.kind,
      roleSlug: user.role?.slug ?? null,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await logAudit({
      request,
      action: "auth.login.2fa",
      actorId: user.id,
      actorLabel: user.name,
      targetType: "User",
      targetId: user.id,
      targetName: user.email,
    });

    reply.send({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        kind: user.kind,
        role: user.role ? { slug: user.role.slug, name: user.role.name } : null,
      },
    });
  });

  app.get("/me", { onRequest: [app.authenticate] }, async (request) => {
    const userId = request.currentUser!.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
      },
    });
    if (!user) throw unauthorized();
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        kind: user.kind,
        role: user.role ? { slug: user.role.slug, name: user.role.name } : null,
        permissions:
          user.role?.rolePermissions
            .filter((rp) => rp.granted)
            .map((rp) => rp.permission.key) ?? [],
      },
    };
  });

  app.post("/logout", { onRequest: [app.authenticate] }, async (request) => {
    await logAudit({
      request,
      action: "auth.logout",
      actorId: request.currentUser!.id,
      actorLabel: "admin",
    });
    return { ok: true };
  });
}
