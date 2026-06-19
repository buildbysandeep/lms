import { randomUUID } from "node:crypto";
import { prisma } from "./prisma.js";
import type { Prisma } from "@prisma/client";
import { safeNotifyTeacher } from "./teacher-notifications.js";
import { safeNotifyAdmin } from "./admin-notifications.js";

export type FinalizePurchaseInput = {
  purchaseId: string;
  paymentBrand?: string | null;
  paymentLast4?: string | null;
  receiptUrl?: string | null;
  metadata?: Prisma.InputJsonValue;
};

/**
 * Completes a pending purchase: marks COMPLETED, enrolls student, credits instructor, updates student spend.
 * Idempotent: safe if purchase already COMPLETED (only ensures enrollment exists).
 */
export async function finalizePurchaseAndEnroll(input: FinalizePurchaseInput) {
  const { purchaseId, paymentBrand, paymentLast4, receiptUrl, metadata } = input;

  const purchaseMeta = await prisma.purchase.findUnique({
    where: { id: purchaseId },
    select: { studentId: true, courseId: true },
  });
  const hadEnrollment =
    purchaseMeta?.courseId != null &&
    Boolean(
      await prisma.enrollment.findUnique({
        where: {
          studentId_courseId: {
            studentId: purchaseMeta.studentId,
            courseId: purchaseMeta.courseId,
          },
        },
      }),
    );

  await prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findUnique({
      where: { id: purchaseId },
      include: {
        course: {
          include: { instructor: true },
        },
      },
    });
    if (!purchase?.courseId || !purchase.course) {
      throw new Error("Purchase or course missing");
    }
    if (purchase.status === "FAILED") {
      throw new Error("Purchase failed");
    }

    const course = purchase.course;
    const studentId = purchase.studentId;
    const courseId = purchase.courseId;
    const amount = purchase.amountCents;
    const applyCredits = purchase.status === "PENDING";

    if (applyCredits) {
      const instructorCut = Math.floor((amount * course.instructor.sharePercent) / 100);
      await tx.purchase.update({
        where: { id: purchaseId },
        data: {
          status: "COMPLETED",
          paymentBrand: paymentBrand ?? purchase.paymentBrand,
          paymentLast4: paymentLast4 ?? purchase.paymentLast4,
          receiptUrl: receiptUrl ?? purchase.receiptUrl,
          invoiceNumber: purchase.invoiceNumber ?? `INV-${Date.now()}`,
          ...(metadata !== undefined ? { metadata: metadata as never } : {}),
        },
      });
      if (instructorCut > 0) {
        await tx.teacherProfile.update({
          where: { id: course.instructor.id },
          data: {
            availableBalanceCents: { increment: instructorCut },
            totalEarningsCents: { increment: instructorCut },
          },
        });
      }
      if (amount > 0) {
        await tx.studentProfile.update({
          where: { id: studentId },
          data: { totalSpentCents: { increment: amount } },
        });
      }
    } else if (purchase.status !== "COMPLETED") {
      throw new Error("Invalid purchase state");
    }

    const existingEnr = await tx.enrollment.findUnique({
      where: { studentId_courseId: { studentId, courseId } },
    });
    if (existingEnr) return;

    const lessonsCount = await tx.courseLesson.count({
      where: { module: { courseId }, isPublished: true },
    });

    await tx.enrollment.create({
      data: {
        studentId,
        courseId,
        status: "ACTIVE",
        totalUnits: lessonsCount,
        lastAccessedAt: new Date(),
      },
    });
    await tx.course.update({
      where: { id: courseId },
      data: { totalStudents: { increment: 1 } },
    });
    await tx.wishlistItem.deleteMany({ where: { studentId, courseId } });
    await tx.activityEvent.create({
      data: {
        studentId,
        type: "COURSE_ENROLLED",
        title: `Enrolled in ${course.title}`,
      },
    });
  });

  if (purchaseMeta?.courseId && !hadEnrollment) {
    void notifyNewEnrollment(purchaseMeta.courseId, purchaseMeta.studentId);
  }
}

/** Free or dev checkout: create completed purchase + enroll in one transaction. */
export async function enrollFreeOrDevCourse(
  studentId: string,
  courseId: string,
  opts: { provider: string },
) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { instructor: true },
  });
  if (!course || course.status !== "PUBLISHED") throw new Error("Course not available");

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) return existing;

  const lessonsCount = await prisma.courseLesson.count({
    where: { module: { courseId }, isPublished: true },
  });

  const amount = course.priceCents;
  const instructorCut = Math.floor((amount * course.instructor.sharePercent) / 100);

  await prisma.$transaction(async (tx) => {
    await tx.purchase.create({
      data: {
        studentId,
        courseId,
        productName: course.title,
        transactionId: `INT-${randomUUID().replace(/-/g, "").slice(0, 24)}`,
        amountCents: amount,
        status: "COMPLETED",
        paymentProvider: opts.provider,
        paymentBrand: amount === 0 ? null : "dev",
        paymentLast4: amount === 0 ? null : "0000",
        invoiceNumber: `INV-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      },
    });

    if (instructorCut > 0) {
      await tx.teacherProfile.update({
        where: { id: course.instructorId },
        data: {
          availableBalanceCents: { increment: instructorCut },
          totalEarningsCents: { increment: instructorCut },
        },
      });
    }
    if (amount > 0) {
      await tx.studentProfile.update({
        where: { id: studentId },
        data: { totalSpentCents: { increment: amount } },
      });
    }

    await tx.enrollment.create({
      data: {
        studentId,
        courseId,
        status: "ACTIVE",
        totalUnits: lessonsCount,
        lastAccessedAt: new Date(),
      },
    });
    await tx.course.update({
      where: { id: courseId },
      data: { totalStudents: { increment: 1 } },
    });
    await tx.wishlistItem.deleteMany({ where: { studentId, courseId } });
    await tx.activityEvent.create({
      data: {
        studentId,
        type: "COURSE_ENROLLED",
        title: `Enrolled in ${course.title}`,
      },
    });
  });

  void notifyNewEnrollment(courseId, studentId);

  return prisma.enrollment.findUniqueOrThrow({
    where: { studentId_courseId: { studentId, courseId } },
  });
}

async function notifyNewEnrollment(courseId: string, studentId: string) {
  const [course, student] = await Promise.all([
    prisma.course.findUnique({
      where: { id: courseId },
      select: { title: true, instructorId: true },
    }),
    prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: { user: { select: { name: true } } },
    }),
  ]);
  if (!course || !student) return;
  safeNotifyTeacher({
    teacherProfileId: course.instructorId,
    kind: "NEW_ENROLLMENT",
    title: "New student enrollment",
    body: `${student.user.name} enrolled in ${course.title}`,
    href: `/courses/${courseId}/students`,
    metadata: { courseId, studentId },
  });
  safeNotifyAdmin({
    kind: "NEW_ENROLLMENT",
    title: "New course enrollment",
    body: `${student.user.name} enrolled in ${course.title}`,
    href: `/students`,
    metadata: { courseId, studentId },
  });
}
