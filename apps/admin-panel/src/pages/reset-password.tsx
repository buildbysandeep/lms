import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { brand } from "@lms/config";
import { api, extractMessage } from "@/lib/api";
import { Button } from "@lms/ui";

export function ResetPasswordPage() {
  const router = useRouter();
  const token = typeof router.query.token === "string" ? router.query.token : "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    try {
      const { data } = await api.post<{ ok: boolean; reason?: string }>("/auth/reset-password", {
        token,
        password,
      });
      if (!data.ok) {
        setError(
          data.reason === "expired"
            ? "This link has expired. Please request a new one."
            : data.reason === "used"
              ? "This link has already been used."
              : "This link is invalid.",
        );
        return;
      }
      setDone(true);
      setTimeout(() => void router.replace("/login"), 1800);
    } catch (err) {
      setError(extractMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface p-6">
      <main className="z-10 w-full max-w-md rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-10 shadow-panel">
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src={brand.logos.markLg}
            alt=""
            width={48}
            height={48}
            className="mb-3 h-12 w-12 rounded-xl"
          />
          <h1 className="font-headline text-2xl font-extrabold text-on-surface">Set a new password</h1>
        </div>

        {!token ? (
          <p className="rounded-lg bg-error-container/60 px-4 py-3 text-sm text-on-error-container">
            Missing reset token. Please use the link from your email.
          </p>
        ) : done ? (
          <div className="rounded-lg bg-secondary-container/40 px-4 py-4 text-center text-sm">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-secondary" />
            Password updated. Redirecting to sign in…
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {["password", "confirm"].map((field) => (
              <div key={field} className="space-y-2">
                <label className="block text-sm font-bold text-on-surface" htmlFor={field}>
                  {field === "password" ? "New password" : "Confirm password"}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                  <input
                    id={field}
                    type="password"
                    required
                    minLength={8}
                    value={field === "password" ? password : confirm}
                    onChange={(e) =>
                      field === "password" ? setPassword(e.target.value) : setConfirm(e.target.value)
                    }
                    className="h-12 w-full rounded-lg border-none bg-surface-container-highest pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>
            ))}
            {error ? (
              <div className="rounded-lg border border-error/40 bg-error-container/60 px-3 py-2 text-sm text-on-error-container">
                {error}
              </div>
            ) : null}
            <Button type="submit" disabled={pending} size="lg" className="w-full">
              {pending ? "Updating…" : "Reset password"}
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

export default ResetPasswordPage;
