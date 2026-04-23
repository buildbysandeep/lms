import bcrypt from "bcryptjs";
import { prisma } from "../../../lib/prisma.js";
import { unauthorized } from "../../../lib/errors.js";

export interface LoginInput {
  email: string;
  password: string;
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

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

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
