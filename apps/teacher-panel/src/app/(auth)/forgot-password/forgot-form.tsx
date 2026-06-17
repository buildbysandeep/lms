"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { forgotPasswordAction } from "../auth-actions";

export function ForgotForm() {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);

  function handle(formData: FormData) {
    const email = String(formData.get("email") ?? "").trim();
    start(async () => {
      await forgotPasswordAction(email);
      setSent(true);
    });
  }

  if (sent) {
    return (
      <div className="rounded-xl bg-emerald-500/10 px-4 py-4 text-sm text-on-surface">
        If an account exists for that email, we&apos;ve sent a password-reset link. Please check your
        inbox (and spam folder).
        <div className="mt-4">
          <Link href="/login" className="font-bold text-primary hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={handle} className="space-y-5">
      <div className="space-y-2">
        <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor="email">
          Email Address
        </label>
        <div className="group relative">
          <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline group-focus-within:text-primary" />
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-4 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="soul-gradient flex w-full items-center justify-center gap-2 rounded-xl py-4 font-headline font-bold text-white shadow-lg shadow-primary/20 disabled:opacity-60"
      >
        <span>{pending ? "Sending…" : "Send reset link"}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
      <p className="text-center text-sm text-on-surface-variant">
        Remembered it?{" "}
        <Link href="/login" className="font-bold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
