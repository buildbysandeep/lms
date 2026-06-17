import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Lock, Mail, ShieldCheck, ArrowRight } from "lucide-react";
import { brand } from "@lms/config";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@lms/ui";
import { extractMessage } from "@/lib/api";

export function LoginPage() {
  const { login, completeTwoFactor, user } = useAuth();
  const router = useRouter();
  const from = typeof router.query.from === "string" ? router.query.from : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      void router.replace(from);
    }
  }, [from, router, user]);

  if (user) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (tempToken) {
        await completeTwoFactor(tempToken, totp.replace(/\s/g, ""));
        await router.replace(from);
      } else {
        await login(email, password);
        await router.replace(from);
      }
    } catch (err) {
      if (err instanceof Error && err.message === "NEEDS_2FA") {
        setTempToken((err as Error & { tempToken: string }).tempToken);
      } else {
        setError(extractMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface p-6">
      <div className="pointer-events-none absolute right-[-10%] top-[-10%] h-[600px] w-[600px] rounded-full bg-primary-fixed/30 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-5%] left-[-5%] h-[400px] w-[400px] rounded-full bg-secondary-fixed/20 blur-[100px]" />

      <div className="hidden lg:absolute lg:right-0 lg:top-0 lg:bottom-0 lg:block lg:w-1/4 lg:bg-surface-container-high/30">
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <div className="absolute h-[800px] w-[800px] animate-pulse rounded-full border border-primary/5" />
          <div className="absolute h-[600px] w-[600px] rounded-full border border-primary/10" />
          <div className="absolute h-[400px] w-[400px] rounded-full border border-primary/20" />
        </div>
      </div>

      <main className="z-10 w-full max-w-lg">
        <div className="mb-10 flex flex-col items-center">
          <img
            src={brand.logos.markLg}
            alt=""
            width={64}
            height={64}
            className="mb-4 h-16 w-16 rounded-xl shadow-xl shadow-primary/30"
          />
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">
            {brand.legalName}
          </h1>
          <p className="mt-1 font-label text-xs font-semibold uppercase tracking-widest text-primary">
            {brand.panels.admin.productLabel}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-panel ghost-border space-y-6 rounded-xl p-10 shadow-panel"
        >
          <div className="space-y-2">
            <label className="block font-headline text-sm font-bold text-on-surface" htmlFor="email">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@excilling.com"
                className="h-14 w-full rounded-lg border-none bg-surface-container-highest/50 pl-12 pr-4 text-sm transition-all placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                className="block font-headline text-sm font-bold text-on-surface"
                htmlFor="password"
              >
                Security Password
              </label>
              <a className="text-xs font-semibold text-primary hover:text-primary-container" href="/forgot-password">
                Forgot Password?
              </a>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••••••"
                className="h-14 w-full rounded-lg border-none bg-surface-container-highest/50 pl-12 pr-4 text-sm transition-all placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          {tempToken ? (
            <div className="space-y-2">
              <label className="block font-headline text-sm font-bold text-on-surface" htmlFor="totp">
                Email verification code
              </label>
              <p className="text-xs text-on-surface-variant">
                We sent a 6-digit code to {email}. Enter it below to finish signing in.
              </p>
              <input
                id="totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={totp}
                onChange={(e) => setTotp(e.target.value)}
                placeholder="6-digit code"
                className="h-14 w-full rounded-lg border-none bg-surface-container-highest/50 px-4 text-sm transition-all placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-error/40 bg-error-container/60 px-3 py-2 text-sm text-on-error-container">
              {error}
            </div>
          ) : null}

          <Button type="submit" disabled={submitting} size="xl" className="w-full">
            {submitting ? "Verifying..." : tempToken ? "Verify & sign in" : "Access Admin Portal"}
            {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
          </Button>

          <div className="mt-4 flex items-start gap-3 rounded-lg bg-surface-container-low p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <p className="text-xs font-medium leading-relaxed text-on-surface-variant">
              Email two-factor authentication is required for all admin accounts. Unauthorized access
              attempts are logged and monitored.
            </p>
          </div>
        </form>

        <footer className="mt-10 flex items-center justify-center gap-6 text-xs font-medium text-outline">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-secondary" />
            Production Server
          </div>
          <span>v2.4.0-stable</span>
          <a className="transition-colors hover:text-on-surface" href="#">
            Security Policy
          </a>
        </footer>
      </main>
    </div>
  );
}

export default LoginPage;
