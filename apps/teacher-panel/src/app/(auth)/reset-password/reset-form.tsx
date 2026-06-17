"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock } from "lucide-react";
import { resetPasswordAction } from "../auth-actions";

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);

  function handle(formData: FormData) {
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirm") ?? "");
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    start(async () => {
      const res = await resetPasswordAction(token, password);
      if (!res.ok) {
        setError(res.error ?? "Could not reset password.");
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/login"), 1800);
    });
  }

  if (!token) {
    return (
      <p className="rounded-xl bg-error-container/60 px-4 py-3 text-sm text-on-error-container">
        Missing reset token. Please use the link from your email.
      </p>
    );
  }

  if (done) {
    return (
      <div className="rounded-xl bg-emerald-500/10 px-4 py-4 text-center text-sm text-on-surface">
        <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
        Password updated. Redirecting you to sign in…
      </div>
    );
  }

  return (
    <form action={handle} className="space-y-5">
      <PasswordField id="password" label="New password" show={show} setShow={setShow} />
      <PasswordField id="confirm" label="Confirm new password" show={show} setShow={setShow} />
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
        <span>{pending ? "Updating…" : "Reset password"}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
      <p className="text-center text-sm text-on-surface-variant">
        <Link href="/login" className="font-bold text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

function PasswordField({
  id,
  label,
  show,
  setShow,
}: {
  id: string;
  label: string;
  show: boolean;
  setShow: (v: boolean) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor={id}>
        {label}
      </label>
      <div className="group relative">
        <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline group-focus-within:text-primary" />
        <input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          required
          minLength={8}
          placeholder="At least 8 characters"
          className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-12 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
