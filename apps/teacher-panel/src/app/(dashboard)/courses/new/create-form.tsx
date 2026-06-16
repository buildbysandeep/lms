"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createCourseAction } from "../actions";
import { ImagePicker } from "@/components/media/image-picker";

type Category = { id: string; name: string };

export function CreateCourseForm({ categories }: { categories: Category[] }) {
  const [pending, start] = useTransition();
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    tagLine: "",
    description: "",
    categoryId: "",
    thumbnailUrl: "",
    priceInr: "499",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.title.trim().length < 3) {
      toast.error("Title must be at least 3 characters.");
      return;
    }
    start(async () => {
      try {
        await createCourseAction({
          title: form.title.trim(),
          subtitle: form.subtitle.trim() || undefined,
          tagLine: form.tagLine.trim() || null,
          description: form.description.trim() || undefined,
          categoryId: form.categoryId || null,
          thumbnailUrl: form.thumbnailUrl.trim() || null,
          priceCents: Math.round(Number(form.priceInr || 0) * 100),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to create course";
        if (!msg.toLowerCase().includes("next_redirect")) toast.error(msg);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="surface-card space-y-6 p-6">
      <Field label="Course title" required>
        <input
          className="input"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="e.g. Mastering Design Systems in Figma"
          maxLength={140}
        />
      </Field>
      <Field
        label="Subtitle"
        hint="One-liner shown on course cards"
      >
        <input
          className="input"
          value={form.subtitle}
          onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
          maxLength={200}
        />
      </Field>
      <Field label="Tag line" hint="Short hook shown under the title">
        <input
          className="input"
          value={form.tagLine}
          onChange={(e) => setForm({ ...form, tagLine: e.target.value })}
          maxLength={100}
        />
      </Field>
      <Field label="Description">
        <textarea
          className="input min-h-[120px]"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={5}
          maxLength={5000}
        />
      </Field>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Field label="Category">
          <select
            className="input"
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          >
            <option value="">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price (₹ INR)">
          <input
            type="number"
            min={0}
            step={1}
            className="input"
            value={form.priceInr}
            onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Thumbnail" hint="Upload an image or paste a URL">
        <ImagePicker
          value={form.thumbnailUrl || null}
          onChange={(url) => setForm({ ...form, thumbnailUrl: url ?? "" })}
          label="Thumbnail"
        />
      </Field>

      <div className="flex items-center justify-end gap-3 pt-2">
        <a href="/courses" className="rounded-xl border border-outline-variant/50 px-5 py-3 text-sm font-bold text-on-surface-variant hover:bg-surface-container">
          Cancel
        </a>
        <button
          type="submit"
          disabled={pending}
          className="soul-gradient rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create & open curriculum →"}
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
    </form>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-on-surface-variant">
        {label}
        {required && <span className="ml-1 text-error">*</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-on-surface-variant">{hint}</span>}
    </label>
  );
}
