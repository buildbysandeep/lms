import Link from "next/link";
import { CreditCard, Download, Receipt } from "lucide-react";
import { apiGet } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type Purchase = {
  id: string;
  productName: string;
  invoiceNumber: string;
  transactionId: string;
  amountCents: number;
  currency: string;
  status: "COMPLETED" | "REFUNDED" | "FAILED" | "PENDING";
  paymentBrand: string | null;
  paymentLast4: string | null;
  receiptUrl: string | null;
  createdAt: string;
  refundedAt: string | null;
  course: { title: string; slug: string; thumbnailUrl: string | null } | null;
};

type Resp = {
  items: Purchase[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  stats: { totalSpentCents: number; totalTransactions: number };
};

const STATUS_STYLES: Record<Purchase["status"], string> = {
  COMPLETED: "bg-emerald-100 text-emerald-900",
  REFUNDED: "bg-amber-100 text-amber-900",
  FAILED: "bg-error-container text-on-error-container",
  PENDING: "bg-outline-variant text-on-surface",
};

export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  if (sp.status) qs.set("status", sp.status);
  if (sp.q) qs.set("q", sp.q);
  if (sp.page) qs.set("page", sp.page);
  const data = await apiGet<Resp>(`/api/student/purchases?${qs.toString()}`);

  const STATUSES = [
    { id: undefined, label: "All" },
    { id: "COMPLETED", label: "Completed" },
    { id: "REFUNDED", label: "Refunded" },
    { id: "PENDING", label: "Pending" },
    { id: "FAILED", label: "Failed" },
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Billing</p>
        <h1 className="font-headline text-4xl font-extrabold">Purchase history</h1>
        <p className="mt-1 text-on-surface-variant">
          Download receipts and review your lifetime spend.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
            Lifetime spend
          </p>
          <p className="mt-1 font-headline text-3xl font-extrabold">
            {formatCurrency(data.stats.totalSpentCents)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
            Completed orders
          </p>
          <p className="mt-1 font-headline text-3xl font-extrabold">
            {data.stats.totalTransactions}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
            Manage payment methods
          </p>
          <Link
            href="/settings?tab=billing"
            className="mt-2 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-on-primary"
          >
            <CreditCard className="h-3.5 w-3.5" /> Go to billing
          </Link>
        </div>
      </div>

      <form action="/purchases" className="flex flex-wrap items-center gap-2">
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search by product or invoice"
          className="flex-1 min-w-[240px] rounded-full border-none bg-surface-container-highest px-4 py-2 text-sm"
        />
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <button className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-on-primary">
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => {
          const p = new URLSearchParams(qs);
          if (s.id) p.set("status", s.id);
          else p.delete("status");
          p.delete("page");
          return (
            <Link
              key={s.label}
              href={`/purchases?${p.toString()}`}
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                (sp.status ?? undefined) === s.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high hover:bg-surface-container-highest"
              }`}
            >
              {s.label}
            </Link>
          );
        })}
      </div>

      {data.items.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <Receipt className="mx-auto h-10 w-10 text-primary" />
          <h3 className="mt-3 font-headline text-lg font-extrabold">No purchases found</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            Try adjusting your filters or browse the catalog.
          </p>
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-container-high text-xs uppercase tracking-widest text-on-surface-variant">
              <tr>
                <th className="py-3 px-5 text-left">Product</th>
                <th className="py-3 px-5 text-left">Date</th>
                <th className="py-3 px-5 text-left">Invoice</th>
                <th className="py-3 px-5 text-left">Amount</th>
                <th className="py-3 px-5 text-left">Status</th>
                <th className="py-3 px-5 text-left">Receipt</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <tr
                  key={p.id}
                  className="border-t border-outline-variant/30 hover:bg-surface-container-lowest"
                >
                  <td className="py-3 px-5">
                    <div className="font-semibold">{p.productName}</div>
                    {p.paymentBrand && (
                      <div className="text-xs text-on-surface-variant">
                        {p.paymentBrand} •••• {p.paymentLast4}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-5 text-on-surface-variant">{formatDate(p.createdAt)}</td>
                  <td className="py-3 px-5">
                    <code className="rounded bg-surface-container-high px-2 py-0.5 text-xs">
                      {p.invoiceNumber}
                    </code>
                  </td>
                  <td className="py-3 px-5 font-bold">
                    {formatCurrency(p.amountCents, p.currency)}
                  </td>
                  <td className="py-3 px-5">
                    <span className={`chip ${STATUS_STYLES[p.status]}`}>{p.status}</span>
                  </td>
                  <td className="py-3 px-5">
                    {p.receiptUrl ? (
                      <a
                        href={p.receiptUrl}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary"
                      >
                        <Download className="h-3 w-3" /> PDF
                      </a>
                    ) : (
                      <span className="text-xs text-on-surface-variant">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 && (
        <nav className="flex items-center justify-center gap-2">
          {Array.from({ length: data.totalPages }).map((_, i) => {
            const p = new URLSearchParams(qs);
            p.set("page", String(i + 1));
            return (
              <Link
                key={i}
                href={`/purchases?${p.toString()}`}
                className={`h-8 w-8 rounded-full text-xs font-bold flex items-center justify-center ${
                  data.page === i + 1
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high"
                }`}
              >
                {i + 1}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
