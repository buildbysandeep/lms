import { prisma } from "./prisma.js";

export function slugifyTeacherName(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
  return base || `instructor-${Date.now()}`;
}

/** Allocate a unique public profile slug from a display name. */
export async function allocateUniqueTeacherSlug(
  name: string,
  excludeTeacherProfileId?: string,
): Promise<string> {
  const root = slugifyTeacherName(name);
  let candidate = root;
  let n = 2;
  while (true) {
    const existing = await prisma.teacherProfile.findFirst({
      where: {
        slug: candidate,
        ...(excludeTeacherProfileId ? { id: { not: excludeTeacherProfileId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${root}-${n++}`;
  }
}

/** Persist a slug when missing (legacy rows) or after a rename. */
export async function ensureTeacherSlug(
  teacherProfileId: string,
  name?: string,
): Promise<string> {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { id: teacherProfileId },
    include: { user: { select: { name: true } } },
  });
  if (!teacher) throw new Error("Teacher profile not found");

  if (teacher.slug) return teacher.slug;

  const slug = await allocateUniqueTeacherSlug(name ?? teacher.user.name, teacher.id);
  await prisma.teacherProfile.update({
    where: { id: teacherProfileId },
    data: { slug },
  });
  return slug;
}
