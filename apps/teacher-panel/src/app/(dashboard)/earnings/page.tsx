import { apiGet } from "@/lib/api";
import { formatCurrency, relativeTime } from "@lms/ui";
import { Banknote, Clock3, DollarSign, PiggyBank, TrendingUp } from "lucide-react";
import { RequestPayoutButton } from "./request-payout";
import { EarningsChart } from "./chart";

export const dynamic = "force-dynamic";

type Overview = {
  balance: {
    currentCents: number;
    pendingCents: number;
    lifetimeEarningsCents: number;
    quarterGrowthPct: number;
  };
  nextPayout: {
    at: string | null;
    intervalDays: number;
    methodLabel: string | null;
    methodLast4: string | null;
  };
  revenueShare: {
    sharePercent: number;
    instructorCents: number;
    platformCents: number;
    processingCents: number;
    grossRangeCents: number;
    tier: string | null;
  };
  series: { label: string; gross: number; net: number }[];
  range: "1m" | "6m" | "1y";
};

type Payout = {
  id: string;
  amountCents: number;
  method: string;
  status: string;
  publicReference: string | null;
  requestedAt: string;
  processedAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
};

export default async function EarningsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: "1m" | "6m" | "1y" }>;
}) {
  const sp = await searchParams;
  const range = sp.range ?? "1m";
  const [overview, payouts] = await Promise.all([
    apiGet<Overview>(`/api/teacher/earnings/?range=${range}`),
    apiGet<Payout[]>("/api/teacher/earnings/payouts"),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Studio finance</p>
          <h1 className="mt-1 font-headline text-3xl font-extrabold text-on-surface">
            Earnings & Payouts
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Track revenue, request payouts, and review your payout history.
          </p>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="surface-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <DollarSign className="h-5 w-5" />
            </div>
            <span className="chip bg-secondary/10 text-secondary">
              +{overview.balance.quarterGrowthPct.toFixed(1)}%
            </span>
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Current balance
          </p>
          <p className="mt-1 font-headline text-3xl font-extrabold text-on-surface">
            {formatCurrency(overview.balance.currentCents)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Pending: {formatCurrency(overview.balance.pendingCents)}
          </p>
          <RequestPayoutButton availableCents={overview.balance.currentCents} />
        </div>

        <div className="surface-card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
            <PiggyBank className="h-5 w-5" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Lifetime earnings
          </p>
          <p className="mt-1 font-headline text-3xl font-extrabold text-on-surface">
            {formatCurrency(overview.balance.lifetimeEarningsCents)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Revenue share {overview.revenueShare.sharePercent}%
            {overview.revenueShare.tier && ` · ${overview.revenueShare.tier} tier`}
          </p>
        </div>

        <div className="surface-card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tertiary/10 text-tertiary">
            <Clock3 className="h-5 w-5" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Next payout
          </p>
          <p className="mt-1 font-headline text-2xl font-extrabold text-on-surface">
            {overview.nextPayout.at
              ? new Date(overview.nextPayout.at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "—"}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            {overview.nextPayout.methodLabel}
            {overview.nextPayout.methodLast4 && ` ····${overview.nextPayout.methodLast4}`}
            {" · Every "}
            {overview.nextPayout.intervalDays} days
          </p>
        </div>
      </section>

      <section className="surface-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-headline text-lg font-bold">Revenue over time</h3>
            <p className="text-sm text-on-surface-variant">Gross vs net payable</p>
          </div>
          <nav className="flex gap-1 rounded-full bg-surface-container-high p-1">
            {(["1m", "6m", "1y"] as const).map((r) => (
              <a
                key={r}
                href={`?range=${r}`}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  range === r ? "bg-primary text-on-primary" : "text-on-surface-variant"
                }`}
              >
                {r.toUpperCase()}
              </a>
            ))}
          </nav>
        </div>
        <EarningsChart series={overview.series} />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]">
        <div className="surface-card p-6">
          <h3 className="font-headline text-lg font-bold">Revenue breakdown</h3>
          <p className="text-sm text-on-surface-variant">
            Gross {formatCurrency(overview.revenueShare.grossRangeCents)} in selected range
          </p>
          <ul className="mt-4 space-y-3">
            <Split
              label={`Your share (${overview.revenueShare.sharePercent}%)`}
              value={overview.revenueShare.instructorCents}
              total={overview.revenueShare.grossRangeCents}
              color="bg-primary"
            />
            <Split
              label="Platform fee"
              value={overview.revenueShare.platformCents}
              total={overview.revenueShare.grossRangeCents}
              color="bg-tertiary"
            />
            <Split
              label="Processing"
              value={overview.revenueShare.processingCents}
              total={overview.revenueShare.grossRangeCents}
              color="bg-outline"
            />
          </ul>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-outline-variant/40 p-4">
            <Banknote className="h-5 w-5 text-primary" />
            <h3 className="font-headline text-lg font-bold">Payout history</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-surface-container-low text-left text-xs uppercase tracking-wider text-on-surface-variant">
              <tr>
                <th className="px-6 py-3 font-bold">Reference</th>
                <th className="px-6 py-3 font-bold">Period</th>
                <th className="px-6 py-3 font-bold">Amount</th>
                <th className="px-6 py-3 font-bold">Status</th>
                <th className="px-6 py-3 font-bold">Date</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} className="border-t border-outline-variant/30">
                  <td className="px-6 py-4 font-semibold">{p.publicReference ?? p.id.slice(0, 8)}</td>
                  <td className="px-6 py-4 text-on-surface-variant">
                    {p.periodStart
                      ? `${new Date(p.periodStart).toLocaleDateString()} — ${p.periodEnd ? new Date(p.periodEnd).toLocaleDateString() : ""}`
                      : "—"}
                  </td>
                  <td className="px-6 py-4 font-bold">{formatCurrency(p.amountCents)}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`chip ${
                        p.status === "COMPLETED"
                          ? "bg-secondary/10 text-secondary"
                          : p.status === "PENDING"
                            ? "bg-tertiary/10 text-tertiary"
                            : "bg-error-container/60 text-on-error-container"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant">
                    {relativeTime(p.requestedAt)}
                  </td>
                </tr>
              ))}
              {payouts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                    No payouts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Split({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const pct = total ? (value / total) * 100 : 0;
  return (
    <li>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold">{label}</span>
        <span className="text-on-surface-variant">
          {formatCurrency(value)} · {pct.toFixed(0)}%
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-container-high">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </li>
  );
}
