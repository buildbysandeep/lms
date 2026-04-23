"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { changePasswordAction } from "./actions";

export function SecuritySection() {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  return (
    <div className="max-w-xl space-y-5">
      <header>
        <h3 className="font-headline text-xl font-extrabold">Change password</h3>
        <p className="text-sm text-on-surface-variant">
          Use a strong password you haven't used elsewhere.
        </p>
      </header>
      <form
        ref={ref}
        action={(fd) =>
          start(async () => {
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
          disabled={pending}
          className="soul-gradient w-full rounded-full py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? "Updating…" : "Update password"}
        </button>
      </form>
    </div>
  );
}
