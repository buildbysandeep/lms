import type { FastifyInstance } from "fastify";
import { prisma } from "../../lib/prisma.js";

export async function publicCertificateRoutes(app: FastifyInstance) {
  app.get("/certificates/verify", async (request) => {
    const q = request.query as { number?: string };
    const number = q.number?.trim();
    if (!number) return { valid: false, message: "Missing certificate number" };

    const cert = await prisma.certificate.findFirst({
      where: { certificateNumber: number },
      include: {
        course: { select: { title: true, slug: true } },
        student: { include: { user: { select: { name: true } } } },
      },
    });
    if (!cert) return { valid: false, message: "Certificate not found" };

    return {
      valid: true,
      certificateNumber: cert.certificateNumber,
      issuedAt: cert.issuedAt,
      courseTitle: cert.course.title,
      recipientName: cert.student.user.name,
    };
  });
}
