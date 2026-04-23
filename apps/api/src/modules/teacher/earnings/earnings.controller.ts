import type { FastifyRequest } from "fastify";
import { z } from "zod";
import * as service from "./earnings.service.js";
import { logAudit } from "../../../lib/audit.js";

const overviewSchema = z.object({
  range: z.enum(["1m", "6m", "1y"]).default("1m"),
});

const requestPayoutSchema = z.object({
  amountCents: z.number().int().min(100),
});

export async function overview(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const q = overviewSchema.parse(request.query ?? {});
  return service.getOverview(teacherId, q.range);
}

export async function payouts(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  return service.listPayouts(teacherId);
}

export async function requestPayout(request: FastifyRequest) {
  const teacherId = request.currentUser!.teacherProfileId!;
  const body = requestPayoutSchema.parse(request.body);
  const payout = await service.requestPayout(teacherId, body.amountCents);
  await logAudit({
    request,
    action: "teacher.payout.requested",
    actorId: request.currentUser!.id,
    targetType: "Payout",
    targetId: payout.id,
    targetName: payout.publicReference ?? undefined,
    metadata: { amountCents: body.amountCents },
  });
  return payout;
}
