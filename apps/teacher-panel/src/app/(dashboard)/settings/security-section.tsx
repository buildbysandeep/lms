"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Lock, Shield } from "lucide-react";
import { changePasswordAction, updateTwoFactorAction } from "./actions";

export function SecuritySection({ twoFactorEnabled }: { twoFactorEnabled: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [enabled, setEnabled] = useState(twoFactorEnabled);
  const [twoFaPending, startTwoFa] = useTransition();
  const [passwordPending, startPassword] = useTransition();

  function toggleTwoFa() {
    const next = !enabled;
    startTwoFa(async () => {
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
    <div className="max-w-xl space-y-8">
      <section className="surface-card space-y-4 p-6">
        <header className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 text-primary" />
          <div>
            <h3 className="font-headline text-xl font-extrabold">Two-factor authentication</h3>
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
            disabled={twoFaPending}
            onClick={toggleTwoFa}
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

      <section className="space-y-5">
        <header>
          <h3 className="font-headline text-xl font-extrabold">Change password</h3>
          <p className="text-sm text-on-surface-variant">
            Use a strong password you haven&apos;t used elsewhere.
          </p>
        </header>
        <form
          ref={ref}
          action={(fd) =>
            startPassword(async () => {
              const res = await changePasswordAction(fd);
              if ("error" in res) toast.error(res.error);
              else {
                toast.success("Password updated");
                ref.current?.reset();
              }
            })
          }
          className="surface-card space-y-4 p-6"
        >
          {["currentPassword", "newPassword", "confirmPassword"].map((name) => {
            const label =
              name === "currentPassword"
                ? "Current password"
                : name === "newPassword"
                  ? "New password"
                  : "Confirm new password";
            return (
              <div key={name} className="space-y-2">
                <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor={name}>
                  {label}
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                  <input
                    id={name}
                    name={name}
                    type="password"
                    required
                    minLength={name === "currentPassword" ? 1 : 8}
                    className="w-full rounded-xl border-none bg-surface-container-highest py-3 pl-11 pr-4 text-sm"
                  />
                </div>
              </div>
            );
          })}
          <button
            type="submit"
            disabled={passwordPending}
            className="soul-gradient w-full rounded-full py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            {passwordPending ? "Updating…" : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}
