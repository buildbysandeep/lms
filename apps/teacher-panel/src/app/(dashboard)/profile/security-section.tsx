"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Shield } from "lucide-react";
import { updateTwoFactorAction } from "./actions";

export function SecuritySection({ twoFactorEnabled }: { twoFactorEnabled: boolean }) {
  const [enabled, setEnabled] = useState(twoFactorEnabled);
  const [pending, start] = useTransition();

  function toggle() {
    const next = !enabled;
    start(async () => {
      const res = await updateTwoFactorAction(next);
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      setEnabled(next);
      toast.success(next ? "Two-factor authentication enabled" : "Two-factor authentication disabled");
    });
  }

  return (
    <section className="surface-card space-y-4 p-6">
      <header className="flex items-start gap-3">
        <Shield className="mt-0.5 h-5 w-5 text-primary" />
        <div>
          <h2 className="font-headline text-xl font-extrabold">Security</h2>
          <p className="text-sm text-on-surface-variant">
            When enabled, we email you a verification code every time you sign in.
          </p>
        </div>
      </header>
      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-surface-container-high px-4 py-3">
        <span className="text-sm font-semibold text-on-surface">Require email code on login</span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={pending}
          onClick={toggle}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
            enabled ? "bg-primary" : "bg-outline-variant/60"
          } disabled:opacity-60`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
              enabled ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </label>
    </section>
  );
}
