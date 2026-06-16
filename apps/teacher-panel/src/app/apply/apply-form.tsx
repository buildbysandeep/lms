"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, User } from "lucide-react";
import { applyAction, type ApplyState } from "./actions";

export function ApplyForm() {
  const [state, formAction, pending] = useActionState<ApplyState, FormData>(applyAction, null);
  const [show, setShow] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <Field id="name" label="Full Name" icon={<User className="h-4 w-4" />} placeholder="Alex Rivers" required />
      <Field
        id="email"
        label="Email Address"
        type="email"
        icon={<Mail className="h-4 w-4" />}
        placeholder="you@example.com"
        required
      />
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
            minLength={8}
            required
            className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-12 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <Field
        id="headline"
        label="Headline"
        icon={<Sparkles className="h-4 w-4" />}
        placeholder="e.g. Senior Product Designer & Educator"
      />
      <Field
        id="expertise"
        label="Areas of expertise"
        icon={<Sparkles className="h-4 w-4" />}
        placeholder="e.g. UX, Figma, Design Systems"
      />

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
        <span>{pending ? "Submitting application…" : "Apply to teach"}</span>
        <ArrowRight className="h-4 w-4" />
      </button>

      <p className="text-center text-[11px] text-on-surface-variant">
        After applying you can start building draft courses immediately. An admin reviews your
        profile before your courses can go live.
      </p>
    </form>
  );
}

function Field({
  id,
  label,
  icon,
  type = "text",
  placeholder,
  required,
}: {
  id: string;
  label: string;
  icon: React.ReactNode;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor={id}>
        {label}
        {required && <span className="ml-1 text-error">*</span>}
      </label>
      <div className="group relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary">
          {icon}
        </span>
        <input
          id={id}
          name={id}
          type={type}
          placeholder={placeholder}
          required={required}
          className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-4 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
        />
      </div>
    </div>
  );
}
