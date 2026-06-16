import { cookies } from "next/headers";
import { apiGet, apiPost } from "./api";
import { AUTH_COOKIE } from "./env";

export type TeacherSession = {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
    kind: "TEACHER";
    teacherProfile: {
      id: string;
      headline: string | null;
      verificationStatus: string;
      sharePercent: number;
      rating: number;
      contributorTier: string | null;
      courseCount: number;
    } | null;
  };
};

export async function getSession(): Promise<TeacherSession | null> {
  const store = await cookies();
  const token = store.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    return await apiGet<TeacherSession>("/api/teacher/auth/me");
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<TeacherSession> {
  const s = await getSession();
  if (!s) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
  }
  return s as TeacherSession;
}

export async function loginTeacher(email: string, password: string) {
  const { token } = await apiPost<{ token: string; user: unknown }>(
    "/api/teacher/auth/login",
    { email, password },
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

export async function applyTeacher(input: {
  name: string;
  email: string;
  password: string;
  headline?: string;
  expertise?: string;
}) {
  const { token } = await apiPost<{ token: string; user: unknown }>(
    "/api/teacher/auth/apply",
    input,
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

export async function logoutTeacher() {
  const store = await cookies();
  store.delete(AUTH_COOKIE);
}
