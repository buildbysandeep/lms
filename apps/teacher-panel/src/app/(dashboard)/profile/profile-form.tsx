"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { updateProfileAction } from "./actions";
import { ImagePicker } from "@/components/media/image-picker";
import { IntroVideoPicker } from "@/components/media/intro-video-picker";

type Initial = {
  name: string;
  bio: string | null;
  avatarUrl: string | null;
  teacherProfile: {
    headline: string | null;
    expertise: string | null;
    linkedInUrl: string | null;
    websiteUrl: string | null;
    youtubeUrl: string | null;
    twitterHandle: string | null;
    introVideoUrl: string | null;
    introVideoAssetId: string | null;
  };
};

export function ProfileForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [uploadingIntro, setUploadingIntro] = useState(false);
  const [form, setForm] = useState({
    name: initial.name ?? "",
    headline: initial.teacherProfile.headline ?? "",
    bio: initial.bio ?? "",
    expertise: initial.teacherProfile.expertise ?? "",
    avatarUrl: initial.avatarUrl ?? "",
    linkedInUrl: initial.teacherProfile.linkedInUrl ?? "",
    websiteUrl: initial.teacherProfile.websiteUrl ?? "",
    youtubeUrl: initial.teacherProfile.youtubeUrl ?? "",
    twitterHandle: initial.teacherProfile.twitterHandle ?? "",
    introVideoUrl: initial.teacherProfile.introVideoUrl ?? "",
    introVideoAssetId: initial.teacherProfile.introVideoAssetId ?? "",
    introVideoPosterUrl: null as string | null,
  });

  function save() {
    start(async () => {
      try {
        await updateProfileAction({
          name: form.name,
          headline: form.headline,
          bio: form.bio,
          expertise: form.expertise,
          avatarUrl: form.avatarUrl || null,
          linkedInUrl: form.linkedInUrl || null,
          websiteUrl: form.websiteUrl || null,
          youtubeUrl: form.youtubeUrl || null,
          twitterHandle: form.twitterHandle || null,
          introVideoUrl: form.introVideoUrl || null,
          introVideoAssetId: form.introVideoAssetId || null,
        });
        toast.success("Profile updated");
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <div className="surface-card space-y-6 p-6">
      <header>
        <h2 className="font-headline text-xl font-extrabold">Edit your public profile</h2>
        <p className="text-sm text-on-surface-variant">
          What learners see when browsing your courses.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Full name">
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Headline">
          <input
            className="input"
            value={form.headline}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
            placeholder="e.g. Senior UX Designer & Educator"
          />
        </Field>
      </div>
      <Field label="Areas of expertise" hint="Comma-separated">
        <input
          className="input"
          value={form.expertise}
          onChange={(e) => setForm({ ...form, expertise: e.target.value })}
          placeholder="Design Systems, Typography, UX Research"
        />
      </Field>
      <Field label="Bio" hint="At least 100 characters for a stronger profile">
        <textarea
          className="input min-h-[140px]"
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
        />
      </Field>
      <Field label="Profile picture" hint="Upload an image or paste a URL">
        <ImagePicker
          value={form.avatarUrl || null}
          onChange={(url) => setForm({ ...form, avatarUrl: url ?? "" })}
          label="Profile picture"
          aspect="aspect-square max-w-[160px]"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="LinkedIn URL">
          <input className="input" value={form.linkedInUrl} onChange={(e) => setForm({ ...form, linkedInUrl: e.target.value })} />
        </Field>
        <Field label="Website">
          <input className="input" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />
        </Field>
        <Field label="YouTube">
          <input className="input" value={form.youtubeUrl} onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })} />
        </Field>
        <Field label="Twitter / X handle">
          <input className="input" value={form.twitterHandle} onChange={(e) => setForm({ ...form, twitterHandle: e.target.value })} />
        </Field>
      </div>
      <Field label="Intro video" hint="A short clip introducing yourself to learners">
        <IntroVideoPicker
          value={{
            url: form.introVideoUrl || null,
            assetId: form.introVideoAssetId || null,
            posterUrl: form.introVideoPosterUrl,
          }}
          onChange={({ url, assetId, posterUrl }) =>
            setForm({
              ...form,
              introVideoUrl: url ?? "",
              introVideoAssetId: assetId ?? "",
              introVideoPosterUrl: posterUrl,
            })
          }
          onUploadingChange={setUploadingIntro}
        />
      </Field>

      <div className="flex items-center justify-end">
        <button
          onClick={save}
          disabled={pending || uploadingIntro}
          className="soul-gradient rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>

      <style>{`
        .input {
          width: 100%;
          padding: 0.75rem 1rem;
          border-radius: 0.75rem;
          background: rgb(217 227 244);
          border: none;
          font-size: 0.875rem;
          color: #121c28;
        }
        .input:focus { outline: 2px solid rgba(0, 74, 198, 0.4); }
      `}</style>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="block space-y-2">
      <span className="text-sm font-semibold text-on-surface-variant">{label}</span>
      {children}
      {hint && <span className="block text-xs text-on-surface-variant">{hint}</span>}
    </div>
  );
}
