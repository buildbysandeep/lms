"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Mail, MapPin, Phone, Save, User } from "lucide-react";
import { updateAccountAction } from "./actions";

type Account = {
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
};

export function AccountForm({ account }: { account: Account }) {
  const [pending, start] = useTransition();

  return (
    <form
      action={(fd) =>
        start(async () => {
          const res = await updateAccountAction(fd);
          if ("error" in res) toast.error(res.error);
          else toast.success("Account updated");
        })
      }
      className="max-w-xl space-y-5"
    >
      <header>
        <h3 className="font-headline text-xl font-extrabold">Account details</h3>
        <p className="text-sm text-on-surface-variant">
          Private contact information for your instructor account.
        </p>
      </header>

      <div className="surface-card space-y-4 p-6">
        <Field
          id="name"
          name="name"
          label="Full name"
          icon={<User className="h-4 w-4" />}
          defaultValue={account.name}
          required
        />
        <Field
          id="email"
          name="email"
          label="Email"
          icon={<Mail className="h-4 w-4" />}
          defaultValue={account.email}
          disabled
          hint="Contact support to change your login email."
        />
        <Field
          id="phone"
          name="phone"
          label="Phone"
          icon={<Phone className="h-4 w-4" />}
          defaultValue={account.phone ?? ""}
          placeholder="+1 555 000 0000"
        />
        <Field
          id="location"
          name="location"
          label="Location"
          icon={<MapPin className="h-4 w-4" />}
          defaultValue={account.location ?? ""}
          placeholder="City, Country"
        />
        <button
          type="submit"
          disabled={pending}
          className="soul-gradient flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function Field({
  id,
  name,
  label,
  icon,
  defaultValue,
  placeholder,
  required,
  disabled,
  hint,
}: {
  id: string;
  name: string;
  label: string;
  icon: React.ReactNode;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="ml-1 text-sm font-semibold text-on-surface-variant" htmlFor={id}>
        {label}
      </label>
      <div className="group relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary">
          {icon}
        </span>
        <input
          id={id}
          name={name}
          defaultValue={defaultValue}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          className="w-full rounded-xl border-none bg-surface-container-highest py-3 pl-11 pr-4 text-sm disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>
      {hint ? <p className="text-xs text-on-surface-variant">{hint}</p> : null}
    </div>
  );
}
