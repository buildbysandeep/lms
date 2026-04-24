import type { FastifyRequest, FastifyReply } from "fastify";
import * as service from "./certificates.service.js";

export async function list(request: FastifyRequest) {
  const studentId = request.currentUser!.studentProfileId!;
  return service.list(studentId);
}

export async function get(request: FastifyRequest) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  return service.get(studentId, id);
}

export async function downloadPdf(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const studentId = request.currentUser!.studentProfileId!;
  const pdf = await service.getPdfBuffer(studentId, id);
  return reply
    .header("Content-Type", "application/pdf")
    .header("Content-Disposition", `attachment; filename="certificate-${id}.pdf"`)
    .send(Buffer.from(pdf));
}
