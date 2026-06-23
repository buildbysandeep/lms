"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { brand } from "@lms/config";
import { API_URL } from "@/lib/env";

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function completeLogin(token: string) {
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    router.push(redirectTo);
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (tempToken) {
        const res = await fetch(`${API_URL}/api/student/auth/login/2fa`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tempToken, code: code.replace(/\s/g, "") }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? "Invalid code");
        await completeLogin(data.token);
        return;
      }
      const res = await fetch(`${API_URL}/api/student/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Invalid credentials");
      if (data.twoFactorRequired) {
        setTempToken(data.tempToken);
        return;
      }
      await completeLogin(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!tempToken ? (
        <>
          <div className="space-y-2">
            <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor="email">
              Email Address
            </label>
            <div className="group relative">
              <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline group-focus-within:text-primary" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-4 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
                required
                placeholder="johndoe@example.com"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <label className="text-sm font-semibold text-on-surface-variant" htmlFor="password">
                Password
              </label>
              <a className="text-xs font-bold text-primary hover:text-primary-container" href="/forgot-password">
                Forgot Password?
              </a>
            </div>
            <div className="group relative">
              <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline group-focus-within:text-primary" />
              <input
                id="password"
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-12 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
                required
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor="code">
            Verification code
          </label>
          <p className="text-xs text-on-surface-variant">We sent a 6-digit code to {email}</p>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="000000"
            className="w-full rounded-xl border-none bg-surface-container-highest py-4 px-4 text-center text-lg tracking-[0.4em] focus:ring-2 focus:ring-primary/40"
            required
          />
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-error-container/60 px-4 py-3 text-sm font-medium text-on-error-container">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="soul-gradient flex w-full items-center justify-center gap-2 rounded-xl py-4 font-headline font-bold text-white shadow-lg shadow-primary/20 disabled:opacity-60"
      >
        <span>
          {pending ? "Please wait…" : tempToken ? "Verify & sign in" : `Sign in to ${brand.displayName}`}
        </span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
