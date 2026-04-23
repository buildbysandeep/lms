import type { FastifyRequest } from "fastify";
import { prisma } from "./prisma.js";

export type AuditInput = {
  action: string;
  actorId?: string | null;
  actorLabel?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  targetName?: string | null;
  metadata?: Record<string, unknown> | null;
  request?: FastifyRequest;
};

export async function logAudit(input: AuditInput): Promise<void> {
  const ip = input.request?.ip ?? null;
  const userAgent = input.request?.headers?.["user-agent"] ?? null;

  try {
    await prisma.auditLog.create({
      data: {
        action: input.action,
        actorId: input.actorId ?? null,
        actorLabel: input.actorLabel ?? null,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        targetName: input.targetName ?? null,
        metadata: (input.metadata ?? undefined) as never,
        ipAddress: ip ?? undefined,
        userAgent: typeof userAgent === "string" ? userAgent : undefined,
      },
    });
  } catch (error) {
    input.request?.log.error({ err: error }, "Failed to persist audit log");
  }
}
