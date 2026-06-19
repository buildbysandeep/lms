"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { signupAction, type AuthState } from "../login/actions";

export function SignupForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(signupAction, null);
  const [show, setShow] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor="name">
          Full Name
        </label>
        <div className="group relative">
          <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline group-focus-within:text-primary" />
          <input
            id="name"
            name="name"
            type="text"
            placeholder="Alex Rivers"
            className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-4 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
            required
          />
        </div>
      </div>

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
            placeholder="you@example.com"
            className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-4 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor="password">
          Password
        </label>
        <div className="group relative">
          <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline group-focus-within:text-primary" />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            placeholder="At least 8 characters"
            className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-12 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
            required
            minLength={8}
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

      {state?.error && (
        <div className="rounded-xl bg-error-container/60 px-4 py-3 text-sm font-medium text-on-error-container">
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="soul-gradient flex w-full items-center justify-center gap-2 rounded-xl py-4 font-headline font-bold text-white shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
      >
        <span>{pending ? "Creating account…" : "Create your account"}</span>
        <ArrowRight className="h-4 w-4" />
      </button>

      <p className="text-center text-[11px] text-on-surface-variant">
        By signing up you agree to our{" "}
        <Link href="/terms" className="underline hover:text-primary">Terms of Service</Link>
        {" & "}
        <Link href="/privacy" className="underline hover:text-primary">Privacy Policy</Link>.
      </p>
    </form>
  );
}
