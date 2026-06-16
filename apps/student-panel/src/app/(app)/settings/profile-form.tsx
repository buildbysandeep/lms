"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { updateProfileAction } from "./actions";
import { ImagePicker } from "@/components/media/image-picker";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  bio: string | null;
  avatarUrl: string | null;
};

type Profile = {
  headline: string | null;
  timezone: string | null;
  language: string;
  weeklyGoalXP: number;
};

export function ProfileForm({ user, profile }: { user: User; profile: Profile }) {
  const [pending, start] = useTransition();
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");

  return (
    <form
      action={(fd) =>
        start(async () => {
          fd.set("avatarUrl", avatarUrl);
          const res = await updateProfileAction(fd);
          if ("error" in res) toast.error(res.error);
          else toast.success("Profile updated");
        })
      }
      className="space-y-6"
    >
      <div className="space-y-2">
        <label className="ml-1 text-sm font-semibold text-on-surface-variant">Profile picture</label>
        <ImagePicker
          value={avatarUrl || null}
          onChange={(url) => setAvatarUrl(url ?? "")}
          label="Profile picture"
          aspect="aspect-square max-w-[160px]"
        />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Full name" name="name" defaultValue={user.name} required />
        <Field label="Email" name="email" defaultValue={user.email} disabled />
        <Field label="Phone" name="phone" defaultValue={user.phone ?? ""} />
        <Field label="Location" name="location" defaultValue={user.location ?? ""} />
        <Field
          label="Professional headline"
          name="headline"
          defaultValue={profile.headline ?? ""}
          placeholder="e.g. Aspiring full-stack developer"
          className="md:col-span-2"
        />
        <Field label="Timezone" name="timezone" defaultValue={profile.timezone ?? ""} />
        <Field label="Preferred language" name="language" defaultValue={profile.language} />
        <Field
          label="Weekly learning goal (XP)"
          name="weeklyGoalXP"
          type="number"
          defaultValue={String(profile.weeklyGoalXP)}
        />
      </div>
      <div className="space-y-2">
        <label className="ml-1 text-sm font-semibold text-on-surface-variant">Bio</label>
        <textarea
          name="bio"
          rows={4}
          defaultValue={user.bio ?? ""}
          placeholder="Tell us about yourself…"
          className="w-full rounded-xl border-none bg-surface-container-highest p-4 text-sm"
        />
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="soul-gradient inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  disabled,
  required,
  className,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <label className="ml-1 text-sm font-semibold text-on-surface-variant">{label}</label>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className="w-full rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm disabled:opacity-60"
      />
    </div>
  );
}
