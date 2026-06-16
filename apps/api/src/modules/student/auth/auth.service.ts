import bcrypt from "bcryptjs";
import { prisma } from "../../../lib/prisma.js";
import { badRequest, conflict, unauthorized } from "../../../lib/errors.js";

export interface LoginInput {
  email: string;
  password: string;
}

export interface SignupInput {
  email: string;
  password: string;
  name: string;
}

export async function validateStudentCredentials(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    include: { studentProfile: true },
  });

  if (!user || !user.passwordHash) throw unauthorized("Invalid credentials");
  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw unauthorized("Invalid credentials");
  if (user.status === "SUSPENDED") throw unauthorized("Account suspended");
  if (user.kind !== "STUDENT") throw unauthorized("Not a student account");
  if (!user.studentProfile) throw unauthorized("Student profile missing");

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return user;
}

export async function signupStudent(input: SignupInput) {
  const email = input.email.toLowerCase().trim();
  if (!email.includes("@")) throw badRequest("Invalid email");
  if (input.password.length < 8) throw badRequest("Password must be at least 8 characters");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw conflict("An account with this email already exists");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      name: input.name.trim() || email.split("@")[0],
      kind: "STUDENT",
      status: "ACTIVE",
      passwordHash,
      avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
        input.name,
      )}&backgroundColor=004ac6&textColor=ffffff`,
      studentProfile: {
        create: {
          headline: "New learner",
        },
      },
    },
    include: { studentProfile: true },
  });
  return user;
}

export async function getStudentSession(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      studentProfile: {
        include: {
          enrollments: { select: { id: true } },
          wishlistItems: { select: { id: true } },
          certificates: { select: { id: true } },
        },
      },
    },
  });
  if (!user || !user.studentProfile) throw unauthorized();
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    kind: user.kind,
    emailVerified: Boolean(user.emailVerifiedAt),
    studentProfile: {
      id: user.studentProfile.id,
      headline: user.studentProfile.headline,
      totalXP: user.studentProfile.totalXP,
      weeklyXP: user.studentProfile.weeklyXP,
      weeklyGoalXP: user.studentProfile.weeklyGoalXP,
      streakDays: user.studentProfile.streakDays,
      longestStreak: user.studentProfile.longestStreak,
      subscriptionTier: user.studentProfile.subscriptionTier,
      subscriptionRenewsAt: user.studentProfile.subscriptionRenewsAt,
      enrollmentCount: user.studentProfile.enrollments.length,
      wishlistCount: user.studentProfile.wishlistItems.length,
      certificateCount: user.studentProfile.certificates.length,
    },
  };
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
