import bcrypt from "bcryptjs";
import { prisma } from "../../../lib/prisma.js";
import { allocateUniqueTeacherSlug } from "../../../lib/teacher-slug.js";
import { safeNotifyAdmin } from "../../../lib/admin-notifications.js";
import { badRequest, conflict, unauthorized } from "../../../lib/errors.js";

export interface LoginInput {
  email: string;
  password: string;
}

export interface ApplyInput {
  name: string;
  email: string;
  password: string;
  headline?: string;
  expertise?: string;
  bio?: string;
}

/**
 * Public instructor application/registration.
 * Creates a TEACHER user with a PENDING TeacherProfile so admins can approve it
 * from the approvals queue before the instructor can publish courses.
 */
export async function applyAsTeacher(input: ApplyInput) {
  const email = input.email.toLowerCase().trim();
  if (!email.includes("@")) throw badRequest("Invalid email");
  if (input.password.length < 8) throw badRequest("Password must be at least 8 characters");
  const name = input.name.trim();
  if (name.length < 2) throw badRequest("Please provide your full name");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw conflict("An account with this email already exists");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const slug = await allocateUniqueTeacherSlug(name);
  const user = await prisma.user.create({
    data: {
      email,
      name,
      kind: "TEACHER",
      // Account is active so they can sign in and build drafts, but the teacher
      // profile is PENDING verification → cannot publish until approved.
      status: "ACTIVE",
      passwordHash,
      bio: input.bio?.trim() || null,
      avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
        name,
      )}&backgroundColor=004ac6&textColor=ffffff`,
      teacherProfile: {
        create: {
          slug,
          headline: input.headline?.trim() || "Aspiring instructor",
          expertise: input.expertise?.trim() || null,
          verificationStatus: "PENDING",
        },
      },
    },
    include: { teacherProfile: true, role: true },
  });

  safeNotifyAdmin({
    kind: "TEACHER_APPLICATION",
    title: "New teacher application",
    body: `${name} applied to become an instructor`,
    href: "/teachers",
    metadata: { userId: user.id, teacherProfileId: user.teacherProfile?.id },
  });

  return user;
}

export async function changePassword(userId: string, current: string, next: string) {
  if (next.length < 8) throw badRequest("New password must be at least 8 characters");
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.passwordHash) throw unauthorized();
  const ok = await bcrypt.compare(current, user.passwordHash);
  if (!ok) throw badRequest("Current password is incorrect");
  const passwordHash = await bcrypt.hash(next, 10);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

export async function validateTeacherCredentials(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    include: { role: true, teacherProfile: true },
  });

  if (!user || !user.passwordHash) throw unauthorized("Invalid credentials");
  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw unauthorized("Invalid credentials");
  if (user.status === "SUSPENDED") throw unauthorized("Account suspended");
  if (user.kind !== "TEACHER") throw unauthorized("Not a teacher account");
  if (!user.teacherProfile) throw unauthorized("Teacher profile missing");

  return user;
}

export async function getTeacherSession(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      teacherProfile: {
        include: { courses: { select: { id: true } } },
      },
    },
  });
  if (!user || !user.teacherProfile) throw unauthorized();
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    kind: user.kind,
    teacherProfile: {
      id: user.teacherProfile.id,
      headline: user.teacherProfile.headline,
      verificationStatus: user.teacherProfile.verificationStatus,
      sharePercent: user.teacherProfile.sharePercent,
      rating: user.teacherProfile.rating,
      contributorTier: user.teacherProfile.contributorTier,
      courseCount: user.teacherProfile.courses.length,
    },
  };
}
