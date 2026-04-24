import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getStoredToken, setStoredToken } from "./api";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  kind: "ADMIN" | "TEACHER" | "STUDENT";
  role: { slug: string; name: string } | null;
  permissions: string[];
};

type AuthState = {
  user: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  completeTwoFactor: (tempToken: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(getStoredToken()));

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    setLoading(true);
    api
      .get<{ user: AdminUser }>("/auth/me")
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      async login(email: string, password: string) {
        const { data } = await api.post<
          | { token: string; user: AdminUser }
          | { twoFactorRequired: true; tempToken: string }
        >("/auth/login", { email, password });
        if ("twoFactorRequired" in data && data.twoFactorRequired) {
          const err = new Error("NEEDS_2FA") as Error & { tempToken: string };
          err.tempToken = data.tempToken;
          throw err;
        }
        const ok = data as { token: string; user: AdminUser };
        setStoredToken(ok.token);
        const me = await api.get<{ user: AdminUser }>("/auth/me");
        setUser(me.data.user);
      },
      async completeTwoFactor(tempToken: string, code: string) {
        const { data } = await api.post<{ token: string; user: AdminUser }>("/auth/login/2fa", {
          tempToken,
          code,
        });
        setStoredToken(data.token);
        const me = await api.get<{ user: AdminUser }>("/auth/me");
        setUser(me.data.user);
      },
      async logout() {
        try {
          await api.post("/auth/logout");
        } catch {
          /* ignore */
        }
        setStoredToken(null);
        setUser(null);
      },
      hasPermission(permission: string) {
        if (!user) return false;
        if (user.role?.slug === "super-admin") return true;
        return user.permissions.includes(permission);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
