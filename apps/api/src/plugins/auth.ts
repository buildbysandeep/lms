import fp from "fastify-plugin";
import fastifyJwt from "@fastify/jwt";
import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../env.js";
import { forbidden, unauthorized } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: {
      sub: string;
      kind: "ADMIN" | "TEACHER" | "STUDENT";
      roleSlug?: string | null;
      pending2fa?: boolean;
    };
    user: {
      sub: string;
      kind: "ADMIN" | "TEACHER" | "STUDENT";
      roleSlug?: string | null;
      pending2fa?: boolean;
    };
  }
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireTeacher: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireStudent: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requirePermission: (
      permissionKey: string,
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }

  interface FastifyRequest {
    currentUser?: {
      id: string;
      kind: "ADMIN" | "TEACHER" | "STUDENT";
      roleSlug: string | null;
      permissions: Set<string>;
      teacherProfileId?: string;
      studentProfileId?: string;
    };
  }
}

export default fp(async (app) => {
  await app.register(fastifyJwt, {
    secret: env.JWT_SECRET,
    sign: { expiresIn: env.JWT_ACCESS_TTL },
  });

  app.decorate("authenticate", async (request: FastifyRequest, _reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch {
      throw unauthorized("Invalid or missing token");
    }

    const payload = request.user;
    if (payload.pending2fa) {
      throw unauthorized("Complete two-factor authentication");
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
        teacherProfile: { select: { id: true } },
        studentProfile: { select: { id: true } },
      },
    });

    if (!user || user.status === "SUSPENDED") {
      throw unauthorized("Account is not active");
    }

    const permissions = new Set<string>();
    user.role?.rolePermissions.forEach((rp) => {
      if (rp.granted) permissions.add(rp.permission.key);
    });

    request.currentUser = {
      id: user.id,
      kind: user.kind,
      roleSlug: user.role?.slug ?? null,
      permissions,
      teacherProfileId: user.teacherProfile?.id,
      studentProfileId: user.studentProfile?.id,
    };
  });

  app.decorate("requireAdmin", async (request: FastifyRequest, reply: FastifyReply) => {
    await app.authenticate(request, reply);
    if (request.currentUser?.kind !== "ADMIN") {
      throw forbidden("Admin access required");
    }
  });

  app.decorate("requireTeacher", async (request: FastifyRequest, reply: FastifyReply) => {
    await app.authenticate(request, reply);
    if (request.currentUser?.kind !== "TEACHER") {
      throw forbidden("Teacher access required");
    }
    if (!request.currentUser.teacherProfileId) {
      throw forbidden("Teacher profile missing");
    }
  });

  app.decorate("requireStudent", async (request: FastifyRequest, reply: FastifyReply) => {
    await app.authenticate(request, reply);
    if (request.currentUser?.kind !== "STUDENT") {
      throw forbidden("Student access required");
    }
    if (!request.currentUser.studentProfileId) {
      throw forbidden("Student profile missing");
    }
  });

  app.decorate("requirePermission", (permissionKey: string) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      await app.authenticate(request, reply);
      const user = request.currentUser;
      if (!user) throw unauthorized();
      if (user.roleSlug === "super-admin") return;
      if (!user.permissions.has(permissionKey)) {
        throw forbidden(`Missing permission: ${permissionKey}`);
      }
    };
  });
});
