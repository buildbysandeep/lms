"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { updateCourseAction } from "../../actions";
import { ImagePicker } from "@/components/media/image-picker";

type Course = {
  id: string;
  title: string;
  subtitle: string | null;
  tagLine: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  priceCents: number;
  categoryId: string | null;
};

type Category = { id: string; name: string };

/** Teachers edit course CONTENT (title, subtitle, description, category, thumbnail).
 *  Price is read-only here — only an admin can change it after creation. */
export function DetailsForm({ course, categories }: { course: Course; categories: Category[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState({
    title: course.title,
    subtitle: course.subtitle ?? "",
    tagLine: course.tagLine ?? "",
    description: course.description ?? "",
    categoryId: course.categoryId ?? "",
    thumbnailUrl: course.thumbnailUrl ?? "",
    priceInr: String(Math.round(course.priceCents / 100)),
  });

  function save() {
    if (form.title.trim().length < 3) {
      toast.error("Title must be at least 3 characters.");
      return;
    }
    start(async () => {
      try {
        await updateCourseAction(course.id, {
          title: form.title.trim(),
          subtitle: form.subtitle.trim() || null,
          tagLine: form.tagLine.trim() || null,
          description: form.description.trim() || null,
          categoryId: form.categoryId || null,
          thumbnailUrl: form.thumbnailUrl.trim() || null,
          priceCents: Math.max(0, Math.round(Number(form.priceInr || 0) * 100)),
        });
        toast.success("Course details saved");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not save");
      }
    });
  }

  return (
    <div className="surface-card space-y-6 p-6">
      <Field label="Course title" required>
        <input className="le-input" value={form.title} maxLength={140} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </Field>
      <Field label="Subtitle">
        <input className="le-input" value={form.subtitle} maxLength={200} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
      </Field>
      <Field label="Tag line">
        <input className="le-input" value={form.tagLine} maxLength={100} onChange={(e) => setForm({ ...form, tagLine: e.target.value })} />
      </Field>
      <Field label="Description">
        <textarea className="le-input min-h-[140px]" value={form.description} maxLength={5000} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>

      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Category">
          <select className="le-input" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
            <option value="">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price (₹ INR)" hint="Set 0 to make the course free (one-click enroll, no payment)">
          <input
            type="number"
            min={0}
            className="le-input"
            value={form.priceInr}
            disabled={Number(form.priceInr) === 0}
            onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
          />
        </Field>
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-outline-variant/40 p-4">
        <div>
          <p className="text-sm font-bold text-on-surface">Free course</p>
          <p className="text-xs text-on-surface-variant">
            When on, the price is ₹0 and students enroll instantly — no payment gateway.
          </p>
        </div>
        <input
          type="checkbox"
          checked={Number(form.priceInr) === 0}
          onChange={(e) =>
            setForm({
              ...form,
              priceInr: e.target.checked ? "0" : String(Math.round((course.priceCents || 49900) / 100) || 499),
            })
          }
          className="h-5 w-5"
        />
      </label>

      <Field label="Thumbnail" hint="Upload an image or paste a URL">
        <ImagePicker value={form.thumbnailUrl || null} onChange={(url) => setForm({ ...form, thumbnailUrl: url ?? "" })} label="Thumbnail" />
      </Field>

      <div className="flex justify-end">
        <button
          onClick={save}
          disabled={pending}
          className="soul-gradient inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {pending ? "Saving…" : "Save details"}
        </button>
      </div>

      <style>{`
        .le-input {
          width: 100%;
          padding: 0.75rem 1rem;
          border-radius: 0.75rem;
          background: rgb(217 227 244 / 0.5);
          border: 1px solid transparent;
          font-size: 0.875rem;
          color: #121c28;
        }
        .le-input:focus { outline: none; border-color: rgba(0,74,198,0.4); background: #fff; }
      `}</style>
    </div>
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
