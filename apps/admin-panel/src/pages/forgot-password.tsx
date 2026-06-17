import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { brand } from "@lms/config";
import { api } from "@/lib/api";
import { Button } from "@lms/ui";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await api.post("/auth/forgot-password", { email });
    } catch {
      /* never reveal whether email exists */
    } finally {
      setPending(false);
      setSent(true);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface p-6">
      <div className="pointer-events-none absolute right-[-10%] top-[-10%] h-[600px] w-[600px] rounded-full bg-primary-fixed/30 blur-[120px]" />
      <main className="z-10 w-full max-w-md rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-10 shadow-panel">
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src={brand.logos.markLg}
            alt=""
            width={48}
            height={48}
            className="mb-3 h-12 w-12 rounded-xl"
          />
          <h1 className="font-headline text-2xl font-extrabold text-on-surface">Forgot password?</h1>
          <p className="mt-2 text-sm text-on-surface-variant">
            Enter your admin email and we&apos;ll send a reset link.
          </p>
        </div>

        {sent ? (
          <div className="rounded-lg bg-secondary-container/40 px-4 py-4 text-sm text-on-surface">
            If an account exists for that email, we&apos;ve sent a password-reset link. Check your inbox
            and spam folder.
            <div className="mt-4">
              <Link href="/login" className="font-semibold text-primary hover:underline">
                Back to sign in
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-sm font-bold text-on-surface" htmlFor="email">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-lg border-none bg-surface-container-highest pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
            <Button type="submit" disabled={pending} size="lg" className="w-full">
              {pending ? "Sending…" : "Send reset link"}
              {!pending ? <ArrowRight className="h-4 w-4" /> : null}
            </Button>
            <p className="text-center text-sm text-on-surface-variant">
              <Link href="/login" className="font-semibold text-primary hover:underline">
                Back to sign in
              </Link>
            </p>
          </form>
        )}
      </main>
    </div>
  );
}

export default ForgotPasswordPage;
