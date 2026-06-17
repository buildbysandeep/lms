"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, User } from "lucide-react";
import { API_URL } from "@/lib/env";

type Step = "email" | "verify" | "form";

export function ApplyForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [applyToken, setApplyToken] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/teacher/auth/apply/send-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Could not send code");
      setStep("verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send code");
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/teacher/auth/apply/verify-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.replace(/\s/g, "") }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Invalid code");
      setApplyToken(data.applyToken);
      setStep("form");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setPending(false);
    }
  }

  async function submitApplication(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!applyToken) return;
    setPending(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") ?? "").trim(),
      email: email.trim(),
      password: String(fd.get("password") ?? ""),
      headline: String(fd.get("headline") ?? "").trim() || undefined,
      expertise: String(fd.get("expertise") ?? "").trim() || undefined,
      applyToken,
    };
    try {
      const res = await fetch(`${API_URL}/api/teacher/auth/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Could not submit application");
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: data.token }),
      });
      router.push("/dashboard?welcome=1");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit application");
    } finally {
      setPending(false);
    }
  }

  if (step === "email") {
    return (
      <form onSubmit={sendCode} className="space-y-5">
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
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border-none bg-surface-container-highest py-4 pl-12 pr-4 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <p className="text-xs text-on-surface-variant">
            We&apos;ll send a verification code to confirm you own this email before you create your account.
          </p>
        </div>
        {error && <ErrorBox message={error} />}
        <SubmitButton pending={pending} label="Send verification code" />
      </form>
    );
  }

  if (step === "verify") {
    return (
      <form onSubmit={verifyCode} className="space-y-5">
        <div className="space-y-2">
          <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor="code">
            Verification code
          </label>
          <p className="text-xs text-on-surface-variant">Enter the 6-digit code sent to {email}</p>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="000000"
            required
            className="w-full rounded-xl border-none bg-surface-container-highest py-4 px-4 text-center text-lg tracking-[0.4em] focus:ring-2 focus:ring-primary/40"
          />
        </div>
        {error && <ErrorBox message={error} />}
        <SubmitButton pending={pending} label="Verify email" />
        <button
          type="button"
          onClick={() => setStep("email")}
          className="w-full text-center text-sm font-semibold text-primary hover:underline"
        >
          Use a different email
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submitApplication} className="space-y-5">
      <Field id="name" label="Full Name" icon={<User className="h-4 w-4" />} placeholder="Alex Rivers" required />
      <div className="rounded-xl bg-surface-container-high px-4 py-3 text-sm text-on-surface-variant">
        <span className="font-semibold text-on-surface">Email verified:</span> {email}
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
      {error && <ErrorBox message={error} />}
      <SubmitButton pending={pending} label="Apply to teach" />
      <p className="text-center text-[11px] text-on-surface-variant">
        After applying you can start building draft courses immediately. An admin reviews your
        profile before your courses can go live.
      </p>
    </form>
  );
}

function SubmitButton({ pending, label }: { pending: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="soul-gradient flex w-full items-center justify-center gap-2 rounded-xl py-4 font-headline font-bold text-white shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
    >
      <span>{pending ? "Please wait…" : label}</span>
      <ArrowRight className="h-4 w-4" />
    </button>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl bg-error-container/60 px-4 py-3 text-sm font-medium text-on-error-container">
      {message}
    </div>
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
