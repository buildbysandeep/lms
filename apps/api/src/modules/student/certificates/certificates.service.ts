import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { buildCertificatePdf } from "../../../lib/certificate-pdf.js";

export async function list(studentId: string) {
  const certs = await prisma.certificate.findMany({
    where: { studentId },
    orderBy: { issuedAt: "desc" },
    include: {
      course: {
        include: {
          category: true,
          instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
        },
      },
    },
  });
  const enrollmentCount = await prisma.enrollment.count({
    where: { studentId },
  });
  const completedCount = await prisma.enrollment.count({
    where: { studentId, status: "COMPLETED" },
  });
  return {
    items: certs.map((c) => ({
      id: c.id,
      certificateNumber: c.certificateNumber,
      title: c.title,
      issuedAt: c.issuedAt,
      shareUrl: c.shareUrl,
      pdfUrl: c.pdfUrl,
      skills: c.skills ?? [],
      course: {
        id: c.course.id,
        slug: c.course.slug,
        title: c.course.title,
        thumbnailUrl: c.course.thumbnailUrl,
        category: c.course.category?.name ?? null,
        instructorName: c.course.instructor.user.name,
      },
    })),
    stats: {
      earned: certs.length,
      enrolled: enrollmentCount,
      completed: completedCount,
      inProgress: enrollmentCount - completedCount,
    },
  };
}

export async function get(studentId: string, id: string) {
  const cert = await prisma.certificate.findUnique({
    where: { id },
    include: {
      course: {
        include: {
          instructor: { include: { user: { select: { name: true, avatarUrl: true } } } },
        },
      },
      student: { include: { user: true } },
    },
  });
  if (!cert || cert.studentId !== studentId) throw notFound("Certificate not found");
  return cert;
}

export async function getPdfBuffer(studentId: string, id: string) {
  const cert = await get(studentId, id);
  return buildCertificatePdf({
    recipientName: cert.student.user.name,
    courseTitle: cert.course.title,
    certificateNumber: cert.certificateNumber,
    issuedAt: cert.issuedAt,
  });
}
