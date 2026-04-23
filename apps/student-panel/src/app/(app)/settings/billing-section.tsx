"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, CreditCard, Plus, Star, Trash2 } from "lucide-react";
import {
  addPaymentMethodAction,
  removePaymentMethodAction,
  setDefaultPaymentMethodAction,
  setSubscriptionAction,
} from "./actions";

type PaymentMethod = {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  holderName: string | null;
  isDefault: boolean;
};

type Subscription = {
  tier: "FREE" | "PREMIUM" | "PRO";
  renewsAt: string | null;
};

const TIERS = [
  {
    id: "FREE" as const,
    name: "Free",
    price: "$0",
    features: ["Preview-only courses", "Limited community access"],
  },
  {
    id: "PREMIUM" as const,
    name: "Premium",
    price: "$19",
    features: ["Unlimited access", "Verified certificates", "Priority support"],
  },
  {
    id: "PRO" as const,
    name: "Pro",
    price: "$49",
    features: ["Everything in Premium", "1:1 mentor sessions", "Team seats"],
  },
];

export function BillingSection({
  paymentMethods,
  subscription,
}: {
  paymentMethods: PaymentMethod[];
  subscription: Subscription;
}) {
  const [pending, start] = useTransition();
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div className="space-y-8">
      <section>
        <header className="mb-4">
          <h3 className="font-headline text-xl font-extrabold">Subscription</h3>
          <p className="text-sm text-on-surface-variant">
            You're on the <strong>{subscription.tier}</strong> plan
            {subscription.renewsAt && (
              <span>
                {" "}
                · Renews {new Date(subscription.renewsAt).toLocaleDateString()}
              </span>
            )}
            .
          </p>
        </header>
        <div className="grid gap-4 md:grid-cols-3">
          {TIERS.map((t) => {
            const active = subscription.tier === t.id;
            return (
              <div
                key={t.id}
                className={`surface-card p-5 ${active ? "ring-2 ring-primary" : ""}`}
              >
                <p className="font-headline text-sm font-bold uppercase tracking-widest text-primary">
                  {t.name}
                </p>
                <p className="mt-2 font-headline text-3xl font-extrabold">
                  {t.price}
                  <span className="text-sm font-normal text-on-surface-variant">/mo</span>
                </p>
                <ul className="mt-3 space-y-1 text-sm text-on-surface-variant">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() =>
                    start(async () => {
                      const res = await setSubscriptionAction(t.id);
                      if ("error" in res) toast.error(res.error);
                      else toast.success(`Switched to ${t.name}`);
                    })
                  }
                  disabled={active || pending}
                  className={`mt-4 w-full rounded-full py-2 text-xs font-bold ${
                    active
                      ? "bg-surface-container-high text-on-surface-variant"
                      : "soul-gradient text-white"
                  } disabled:opacity-60`}
                >
                  {active ? "Current plan" : `Upgrade to ${t.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <header className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-headline text-xl font-extrabold">Payment methods</h3>
            <p className="text-sm text-on-surface-variant">
              Securely manage your saved cards for upgrades and purchases.
            </p>
          </div>
          <button
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-on-primary"
          >
            <Plus className="h-4 w-4" /> Add card
          </button>
        </header>

        {showAdd && (
          <form
            action={(fd) =>
              start(async () => {
                const res = await addPaymentMethodAction(fd);
                if ("error" in res) toast.error(res.error);
                else {
                  toast.success("Card added");
                  setShowAdd(false);
                }
              })
            }
            className="surface-card mb-4 grid gap-3 p-5 md:grid-cols-5"
          >
            <input
              name="brand"
              placeholder="Brand (Visa)"
              defaultValue="Visa"
              className="rounded-xl bg-surface-container-highest px-3 py-2 text-sm"
              required
            />
            <input
              name="last4"
              placeholder="Last 4"
              maxLength={4}
              className="rounded-xl bg-surface-container-highest px-3 py-2 text-sm"
              required
            />
            <input
              name="expMonth"
              type="number"
              placeholder="MM"
              min={1}
              max={12}
              className="rounded-xl bg-surface-container-highest px-3 py-2 text-sm"
              required
            />
            <input
              name="expYear"
              type="number"
              placeholder="YYYY"
              min={2024}
              max={2099}
              className="rounded-xl bg-surface-container-highest px-3 py-2 text-sm"
              required
            />
            <input
              name="holderName"
              placeholder="Name on card"
              className="rounded-xl bg-surface-container-highest px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={pending}
              className="soul-gradient md:col-span-5 rounded-full py-2 text-sm font-bold text-white disabled:opacity-60"
            >
              {pending ? "Adding…" : "Add payment method"}
            </button>
          </form>
        )}

        {paymentMethods.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-on-surface-variant">
            <CreditCard className="mx-auto mb-2 h-8 w-8 text-primary" />
            No saved cards yet.
          </div>
        ) : (
          <ul className="space-y-2">
            {paymentMethods.map((pm) => (
              <li key={pm.id} className="surface-card flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-12 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                    {pm.brand.slice(0, 4)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">
                      {pm.brand} •••• {pm.last4}
                      {pm.isDefault && (
                        <span className="chip ml-2 bg-primary/10 text-primary">
                          <Star className="h-3 w-3 fill-current" /> Default
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {pm.holderName ?? "—"} · Exp {String(pm.expMonth).padStart(2, "0")}/{pm.expYear}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!pm.isDefault && (
                    <button
                      onClick={() =>
                        start(async () => {
                          const res = await setDefaultPaymentMethodAction(pm.id);
                          if ("error" in res) toast.error(res.error);
                          else toast.success("Set as default");
                        })
                      }
                      className="rounded-full bg-surface-container-high px-3 py-1.5 text-xs font-bold hover:bg-surface-container-highest"
                    >
                      Set default
                    </button>
                  )}
                  <button
                    onClick={() =>
                      start(async () => {
                        const res = await removePaymentMethodAction(pm.id);
                        if ("error" in res) toast.error(res.error);
                        else toast.success("Card removed");
                      })
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
