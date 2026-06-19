import dayjs from "dayjs";
import { prisma } from "../../../lib/prisma.js";
import { assertCourseOwnership } from "../shared/course-access.service.js";
import { badRequest, notFound } from "../../../lib/errors.js";

/** Minimum description length required before a course can go live. */
const MIN_DESCRIPTION_LENGTH = 120;

export type ChecklistItem = { key: string; label: string; passed: boolean };

/**
 * Publish-readiness checklist. A course must satisfy every item before it can
 * be submitted for review or published.
 */
export async function getPublishReadiness(courseId: string, teacherProfileId: string) {
  await assertCourseOwnership(courseId, teacherProfileId);
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      modules: { include: { lessons: { select: { isPublished: true } } } },
    },
  });
  if (!course) throw notFound("Course not found");

  const publishedLessons = course.modules.reduce(
    (acc, m) => acc + m.lessons.filter((l) => l.isPublished).length,
    0,
  );

  const items: ChecklistItem[] = [
    {
      key: "thumbnail",
      label: "Course thumbnail uploaded",
      passed: Boolean(course.thumbnailUrl),
    },
    {
      key: "description",
      label: `Description is at least ${MIN_DESCRIPTION_LENGTH} characters`,
      passed: (course.description?.trim().length ?? 0) >= MIN_DESCRIPTION_LENGTH,
    },
    {
      key: "price",
      label: "Price is set (free or paid)",
      // priceCents defaults to a valid integer (0 = free); always considered set.
      passed: Number.isInteger(course.priceCents) && course.priceCents >= 0,
    },
    {
      key: "lessons",
      label: "At least one published lesson",
      passed: publishedLessons >= 1,
    },
    {
      key: "category",
      label: "Category selected",
      passed: Boolean(course.categoryId),
    },
  ];

  return {
    ready: items.every((i) => i.passed),
    items,
    publishedLessons,
  };
}

async function assertReadyToGoLive(courseId: string, teacherProfileId: string) {
  const readiness = await getPublishReadiness(courseId, teacherProfileId);
  if (!readiness.ready) {
    const missing = readiness.items
      .filter((i) => !i.passed)
      .map((i) => i.label)
      .join("; ");
    throw badRequest(`Course is not ready to publish. Complete: ${missing}`, "NOT_READY");
  }
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export async function uniqueSlug(base: string) {
  const root = slugify(base) || `course-${Date.now()}`;
  let candidate = root;
  let n = 2;
  while (true) {
    const existing = await prisma.course.findUnique({ where: { slug: candidate } });
    if (!existing) return candidate;
    candidate = `${root}-${n++}`;
  }
}

export type CourseListFilter = "all" | "published" | "drafts";

export async function listCourses(teacherProfileId: string, filter: CourseListFilter = "all") {
  const where: Record<string, unknown> = { instructorId: teacherProfileId };
  if (filter === "published") where.status = "PUBLISHED";
  if (filter === "drafts") where.status = { in: ["DRAFT", "PENDING_REVIEW", "REJECTED", "ARCHIVED"] };

  const courses = await prisma.course.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      category: { select: { id: true, name: true, colorHex: true } },
      _count: { select: { enrollments: true } },
    },
  });

  const revenueMap = await prisma.purchase.groupBy({
    by: ["courseId"],
    where: { courseId: { in: courses.map((c) => c.id) } },
    _sum: { amountCents: true },
  });
  const byCourse = new Map(revenueMap.map((r) => [r.courseId!, r._sum.amountCents ?? 0]));

  return courses.map((c) => ({
    id: c.id,
    title: c.title,
    subtitle: c.subtitle,
    slug: c.slug,
    thumbnailUrl: c.thumbnailUrl,
    status: c.status,
    editorStep: c.editorStep,
    priceCents: c.priceCents,
    totalStudents: c._count.enrollments || c.totalStudents,
    totalRevenueCents: byCourse.get(c.id) ?? 0,
    avgRating: c.avgRating,
    totalReviews: c.totalReviews,
    category: c.category,
    lastContentEditAt: c.lastContentEditAt ?? c.updatedAt,
    updatedAt: c.updatedAt,
    createdAt: c.createdAt,
    tagLine: c.tagLine,
  }));
}

export async function coursesSummary(teacherProfileId: string) {
  const [total, publishedCount, draftCount] = await Promise.all([
    prisma.course.count({ where: { instructorId: teacherProfileId } }),
    prisma.course.count({ where: { instructorId: teacherProfileId, status: "PUBLISHED" } }),
    prisma.course.count({
      where: { instructorId: teacherProfileId, status: { in: ["DRAFT", "PENDING_REVIEW"] } },
    }),
  ]);

  const courseIds = (await prisma.course.findMany({
    where: { instructorId: teacherProfileId },
    select: { id: true },
  })).map((c) => c.id);

  const totalEnrollments = await prisma.enrollment.count({
    where: { courseId: { in: courseIds } },
  });
  const thirtyAgo = dayjs().subtract(30, "day").toDate();
  const sixtyAgo = dayjs().subtract(60, "day").toDate();

  const [newThisMonth, newPrevMonth, revenueAgg] = await Promise.all([
    prisma.enrollment.count({
      where: { courseId: { in: courseIds }, createdAt: { gte: thirtyAgo } },
    }),
    prisma.enrollment.count({
      where: {
        courseId: { in: courseIds },
        createdAt: { gte: sixtyAgo, lt: thirtyAgo },
      },
    }),
    prisma.purchase.aggregate({
      where: { courseId: { in: courseIds } },
      _sum: { amountCents: true },
    }),
  ]);

  const reviews = await prisma.review.findMany({
    where: { courseId: { in: courseIds } },
    select: { rating: true },
  });
  const avgRating = reviews.length
    ? +(reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(2)
    : 0;

  const growthPct =
    newPrevMonth === 0 ? (newThisMonth > 0 ? 100 : 0) : ((newThisMonth - newPrevMonth) / newPrevMonth) * 100;

  return {
    total,
    publishedCount,
    draftCount,
    totalEnrollments,
    reviewCount: reviews.length,
    avgRating,
    netEarningsCents: Math.floor(((revenueAgg._sum.amountCents ?? 0) * 80) / 100),
    enrollmentGrowthPct: +growthPct.toFixed(1),
  };
}

export interface CreateBasicsInput {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  categoryId?: string | null;
  thumbnailUrl?: string | null;
  priceCents?: number;
  tagLine?: string | null;
  learningOutcomes?: string[];
}

export async function createCourse(teacherProfileId: string, input: CreateBasicsInput) {
  const slug = await uniqueSlug(input.title);
  return prisma.course.create({
    data: {
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      categoryId: input.categoryId ?? null,
      thumbnailUrl: input.thumbnailUrl,
      priceCents: input.priceCents ?? 0,
      slug,
      tagLine: input.tagLine,
      instructorId: teacherProfileId,
      status: "DRAFT",
      editorStep: "BASICS",
      lastContentEditAt: new Date(),
    },
  });
}

export async function getCourse(courseId: string, teacherProfileId: string) {
  await assertCourseOwnership(courseId, teacherProfileId);
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      category: { select: { id: true, name: true } },
      _count: { select: { enrollments: true, reviews: true } },
    },
  });
  if (!course) throw notFound();
  return course;
}

export interface UpdateBasicsInput extends Partial<CreateBasicsInput> {
  editorStep?: "BASICS" | "CURRICULUM" | "PRICING" | "REVIEW";
}

export async function updateBasics(
  courseId: string,
  teacherProfileId: string,
  input: UpdateBasicsInput,
) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const learningOutcomes =
    input.learningOutcomes !== undefined
      ? input.learningOutcomes.filter((item) => item.trim().length > 0).slice(0, 8)
      : undefined;

  return prisma.course.update({
    where: { id: courseId },
    data: {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.subtitle !== undefined && { subtitle: input.subtitle }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
      ...(input.thumbnailUrl !== undefined && { thumbnailUrl: input.thumbnailUrl }),
      ...(input.priceCents !== undefined && { priceCents: input.priceCents }),
      ...(input.tagLine !== undefined && { tagLine: input.tagLine }),
      ...(learningOutcomes !== undefined && { learningOutcomes }),
      ...(input.editorStep !== undefined && { editorStep: input.editorStep }),
      lastContentEditAt: new Date(),
    },
  });
}

export async function requestCourseDeletion(courseId: string, teacherProfileId: string) {
  await assertCourseOwnership(courseId, teacherProfileId);
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, title: true, deletionRequestedAt: true },
  });
  if (!course) throw notFound("Course not found");
  if (course.deletionRequestedAt) {
    throw badRequest("A deletion request is already pending admin review");
  }
  return prisma.course.update({
    where: { id: courseId },
    data: { deletionRequestedAt: new Date() },
    select: { id: true, title: true, deletionRequestedAt: true },
  });
}

export async function submitForReview(courseId: string, teacherProfileId: string) {
  await assertCourseOwnership(courseId, teacherProfileId);
  await assertReadyToGoLive(courseId, teacherProfileId);
  return prisma.course.update({
    where: { id: courseId },
    data: {
      status: "PENDING_REVIEW",
      submittedAt: new Date(),
      editorStep: "REVIEW",
    },
  });
}

/**
 * "Publish" from the teacher panel.
 *
 * Self-publish is removed for everyone except VERIFIED instructors. All others
 * are routed into the admin review queue (PENDING_REVIEW). VERIFIED instructors
 * may publish directly, but still must pass the readiness checklist.
 *
 * Returns the resulting course plus a `requiresReview` flag so the UI can show
 * the right message.
 */
export async function publishCourse(courseId: string, teacherProfileId: string) {
  await assertCourseOwnership(courseId, teacherProfileId);
  await assertReadyToGoLive(courseId, teacherProfileId);

  const teacher = await prisma.teacherProfile.findUnique({
    where: { id: teacherProfileId },
    select: { verificationStatus: true },
  });
  const isVerified = teacher?.verificationStatus === "VERIFIED";

  if (!isVerified) {
    const course = await prisma.course.update({
      where: { id: courseId },
      data: {
        status: "PENDING_REVIEW",
        submittedAt: new Date(),
        editorStep: "REVIEW",
      },
    });
    return { course, requiresReview: true as const };
  }

  const course = await prisma.course.update({
    where: { id: courseId },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date(),
      reviewedAt: new Date(),
    },
  });
  return { course, requiresReview: false as const };
}
