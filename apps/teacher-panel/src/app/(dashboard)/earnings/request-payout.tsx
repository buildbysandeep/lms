"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@lms/ui";
import { requestPayoutAction } from "./actions";

export function RequestPayoutButton({ availableCents }: { availableCents: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [usd, setUsd] = useState(String((availableCents / 100).toFixed(0)));

  function submit() {
    const cents = Math.round(Number(usd) * 100);
    if (!cents || cents <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (cents > availableCents) {
      toast.error("Amount exceeds your available balance");
      return;
    }
    start(async () => {
      try {
        await requestPayoutAction(cents);
        toast.success("Payout requested");
        setOpen(false);
        router.refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <div className="mt-4">
      {open ? (
        <div className="space-y-2 rounded-xl bg-surface-container-high p-3">
          <label className="block text-xs font-semibold text-on-surface-variant">
            Amount (USD) · Available {formatCurrency(availableCents)}
          </label>
          <input
            type="number"
            min={0}
            max={availableCents / 100}
            step={10}
            value={usd}
            onChange={(e) => setUsd(e.target.value)}
            className="w-full rounded-lg border-none bg-surface-container-lowest px-3 py-2 text-sm focus:ring-2 focus:ring-primary/40"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setOpen(false)}
              className="flex-1 rounded-lg border border-outline-variant/50 px-3 py-2 text-xs font-bold text-on-surface-variant"
            >
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={pending}
              className="soul-gradient flex-1 rounded-lg px-3 py-2 text-xs font-bold text-white"
            >
              {pending ? "Requesting…" : "Request"}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          disabled={availableCents <= 0}
          className="soul-gradient w-full rounded-xl py-2 text-sm font-bold text-white shadow-lg shadow-primary/20 disabled:opacity-60"
        >
          Request payout
        </button>
      )}
    </div>
  );
}
