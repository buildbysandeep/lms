import type { User } from "@prisma/client";
import { issueEmailOtp, verifyEmailOtp } from "./email-otp.js";
import { sendLoginCodeEmail } from "./email-templates/index.js";

/** Admins always use email OTP; teachers/students only when opted in. */
export function requiresLoginOtp(user: Pick<User, "kind" | "twoFactorEnabled">): boolean {
  if (user.kind === "ADMIN") return true;
  return user.twoFactorEnabled;
}

export async function sendLoginOtp(user: Pick<User, "id" | "email" | "name">): Promise<void> {
  const code = await issueEmailOtp({
    email: user.email,
    userId: user.id,
    purpose: "LOGIN_2FA",
  });
  await sendLoginCodeEmail({ to: user.email, name: user.name, code }).catch(() => {});
}

export async function verifyLoginOtp(
  user: Pick<User, "id" | "email">,
  code: string,
): Promise<boolean> {
  return verifyEmailOtp({
    email: user.email,
    userId: user.id,
    purpose: "LOGIN_2FA",
    code,
  });
}
