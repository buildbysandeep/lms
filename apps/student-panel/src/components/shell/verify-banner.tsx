"use client";

import { useState, useTransition } from "react";
import { MailWarning, X } from "lucide-react";
import { toast } from "sonner";
import { resendVerificationAction } from "@/app/(auth)/resend-action";

export function VerifyBanner() {
  const [pending, start] = useTransition();
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  function resend() {
    start(async () => {
      try {
        const res = await resendVerificationAction();
        if (res.sent) toast.success("Verification email sent — check your inbox.");
        else toast.message("Verification email queued (check your inbox or spam).");
      } catch {
        toast.error("Could not send verification email.");
      }
    });
  }

  return (
    <div className="flex items-center gap-3 border-b border-amber-500/30 bg-amber-500/10 px-6 py-2.5 text-sm">
      <MailWarning className="h-4 w-4 shrink-0 text-amber-600" />
      <span className="flex-1 text-on-surface">
        Please verify your email address to unlock purchases and certificates.
      </span>
      <button
        onClick={resend}
        disabled={pending}
        className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-700 hover:bg-amber-500/30 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Resend email"}
      </button>
      <button
        onClick={() => setDismissed(true)}
        className="rounded-md p-1 text-on-surface-variant hover:bg-amber-500/20"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
