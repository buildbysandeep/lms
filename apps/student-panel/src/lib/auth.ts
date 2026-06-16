import { cookies } from "next/headers";
import { apiGet, apiPost } from "./api";
import { AUTH_COOKIE } from "./env";

export type StudentSession = {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    kind: "STUDENT";
    emailVerified?: boolean;
    studentProfile: {
      id: string;
      headline: string | null;
      totalXP: number;
      weeklyXP: number;
      weeklyGoalXP: number;
      streakDays: number;
      longestStreak: number;
      subscriptionTier: "FREE" | "PREMIUM" | "PRO";
      subscriptionRenewsAt: string | null;
      enrollmentCount: number;
      wishlistCount: number;
      certificateCount: number;
    };
  };
};

export async function getSession(): Promise<StudentSession | null> {
  const store = await cookies();
  const token = store.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    return await apiGet<StudentSession>("/api/student/auth/me");
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<StudentSession> {
  const s = await getSession();
  if (!s) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
  }
  return s as StudentSession;
}

export async function loginStudent(email: string, password: string) {
  const { token } = await apiPost<{ token: string; user: unknown }>(
    "/api/student/auth/login",
    { email, password },
    { noAuth: true },
  );
  const store = await cookies();
  store.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

export async function signupStudent(email: string, password: string, name: string) {
  const { token } = await apiPost<{ token: string; user: unknown }>(
    "/api/student/auth/signup",
    { email, password, name },
    { noAuth: true },
  );
  const store = await cookies();
  store.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

export async function logoutStudent() {
  const store = await cookies();
  store.delete(AUTH_COOKIE);
}
