import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../../lib/prisma.js";
import { unauthorized } from "../../../lib/errors.js";
import { logAudit } from "../../../lib/audit.js";
import { requiresLoginOtp, sendLoginOtp, verifyLoginOtp } from "../../../lib/login-2fa.js";
import {
  requestPasswordReset,
  resetPassword,
} from "../../../lib/auth-flows.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const twoFaSchema = z.object({
  tempToken: z.string().min(1),
  code: z.string().min(6).max(10),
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

    if (requiresLoginOtp(user)) {
      await sendLoginOtp(user);
      const tempToken = app.jwt.sign(
        {
          sub: user.id,
          kind: user.kind,
          roleSlug: user.role?.slug ?? null,
          pending2fa: true,
        },
        { expiresIn: "10m" },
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
        role: user.role ? { slug: user.role.slug, name: user.role.name } : null,
      },
    });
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
    if (!user || user.kind !== "ADMIN") throw unauthorized();

    const ok = await verifyLoginOtp(user, body.code);
    if (!ok) throw unauthorized("Invalid or expired code");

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

  app.post("/forgot-password", async (request) => {
    const { email } = z.object({ email: z.string().email() }).parse(request.body);
    await requestPasswordReset(email, "ADMIN");
    return { ok: true };
  });

  app.post("/reset-password", async (request) => {
    const body = z
      .object({ token: z.string().min(1), password: z.string().min(8) })
      .parse(request.body);
    const res = await resetPassword(body.token, body.password);
    if (!res.ok) return { ok: false, reason: res.reason };
    await logAudit({ request, action: "auth.password_reset" });
    return { ok: true };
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
