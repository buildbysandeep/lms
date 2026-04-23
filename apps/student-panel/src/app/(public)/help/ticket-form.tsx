"use client";

import { useActionState } from "react";
import { LifeBuoy, Send } from "lucide-react";
import { submitTicketAction, type TicketState } from "./actions";

export function TicketForm() {
  const [state, formAction, pending] = useActionState<TicketState, FormData>(
    submitTicketAction,
    null,
  );

  return (
    <form action={formAction} className="surface-card space-y-4 p-6">
      <div className="flex items-center gap-3">
        <div className="soul-gradient flex h-10 w-10 items-center justify-center rounded-xl">
          <LifeBuoy className="h-5 w-5 text-white" />
        </div>
        <div>
          <h3 className="font-headline text-lg font-extrabold">Still stuck? Contact support.</h3>
          <p className="text-xs text-on-surface-variant">
            We typically reply within 24 hours.
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <input
          name="subject"
          required
          placeholder="Subject"
          className="rounded-xl bg-surface-container-highest px-4 py-3 text-sm"
        />
        <select
          name="category"
          className="rounded-xl bg-surface-container-highest px-4 py-3 text-sm"
        >
          <option value="">General question</option>
          <option value="billing">Billing & payments</option>
          <option value="course">Course content</option>
          <option value="account">Account & login</option>
          <option value="technical">Technical issue</option>
        </select>
      </div>
      <textarea
        name="body"
        required
        rows={5}
        placeholder="Describe your issue with as much detail as possible…"
        className="w-full rounded-xl bg-surface-container-highest p-4 text-sm"
      />

      {state?.error && (
        <div className="rounded-xl bg-error-container/60 px-4 py-3 text-sm font-medium text-on-error-container">
          {state.error}
        </div>
      )}
      {state?.ok && (
        <div className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-medium text-emerald-900">
          Ticket submitted! We'll get back to you soon.
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="soul-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {pending ? "Sending…" : "Submit ticket"}
      </button>
    </form>
  );
}
