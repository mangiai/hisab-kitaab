"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { PAYMENT_TYPE_META } from "@/lib/csv/payment-type";
import type { PaymentType } from "@/lib/csv/payment-type";
import type { NormalizedTransaction } from "@/lib/csv/types";
import { formatPKR } from "@/lib/format";

const PERIODS = [
  { value: "7", label: "7 Days" },
  { value: "30", label: "30 Days" },
  { value: "90", label: "3 Months" },
  { value: "180", label: "6 Months" },
  { value: "365", label: "1 Year" },
  { value: "all", label: "All Time" },
];

const PAYMENT_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All types" },
  ...Object.entries(PAYMENT_TYPE_META).map(([value, m]) => ({
    value,
    label: m.label,
  })),
];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<NormalizedTransaction[]>([]);
  const [accounts, setAccounts] = useState<{ id: string; name: string }[]>([]);
  const [accountFilter, setAccountFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [period, setPeriod] = useState("30");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/dashboard?account=${accountFilter}`);
    const json = await res.json();
    setLoading(false);
    if (res.ok) {
      setTransactions(json.transactions ?? []);
      setAccounts(json.accounts ?? []);
    }
  }, [accountFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(() => {
    const set = new Set(transactions.map((t) => t.category));
    return ["all", ...set];
  }, [transactions]);

  const filtered = transactions.filter((t) => {
    if (paymentFilter !== "all" && t.paymentType !== paymentFilter) return false;
    if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
    if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
    if (period !== "all") {
      const days = Number(period);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      if (new Date(t.date) < cutoff) return false;
    }
    return true;
  });

  return (
    <>
      <PageHeader
        title="Transactions"
        description="View and manage all your transactions. Edit categories inline or bulk update — coming soon."
      >
        <div className="period-pills">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              className={`period-pill ${period === p.value ? "period-pill-active" : ""}`}
              onClick={() => setPeriod(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="bento">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Recent transactions</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost text-xs" disabled title="Soon">
              Detect transfers
            </button>
            <button type="button" className="btn-ghost text-xs" disabled title="Soon">
              Export CSV
            </button>
            <button type="button" className="btn-ghost text-xs" disabled title="Soon">
              Export PDF
            </button>
            <Link href="/upload" className="btn-primary text-xs">
              + Add via upload
            </Link>
          </div>
        </div>

        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select
            className="input-field"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
          >
            <option value="all">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select
            className="input-field"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          >
            {PAYMENT_FILTERS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <select
            className="input-field"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "all" ? "All categories" : c}
              </option>
            ))}
          </select>
          <input
            className="input-field"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-[var(--muted)] animate-pulse">
            Loading transactions…
          </p>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-[var(--muted)]">No transactions found.</p>
            <Link href="/upload" className="btn-primary mt-4 inline-block">
              Upload statement
            </Link>
          </div>
        ) : (
          <div className="max-h-[65vh] overflow-x-auto overflow-y-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="sticky top-0 bg-[var(--bg-elevated)]">
                <tr className="text-left text-[var(--muted)]">
                  <th className="p-2">Date</th>
                  <th className="p-2">Summary</th>
                  <th className="p-2">Payment</th>
                  <th className="p-2">Category</th>
                  <th className="p-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 300).map((t) => (
                  <tr key={t.dedupeHash + t.date} className="border-t border-[var(--border)]">
                    <td className="p-2 whitespace-nowrap text-[var(--muted)]">{t.date}</td>
                    <td className="max-w-[200px] truncate p-2" title={t.description}>
                      {t.simplifiedDescription || t.description}
                    </td>
                    <td className="p-2">
                      <span className="pill bg-[var(--bg-elevated)] text-[10px]">
                        {PAYMENT_TYPE_META[t.paymentType as PaymentType]?.emoji}{" "}
                        {t.paymentLabel}
                      </span>
                    </td>
                    <td className="p-2">
                      <span className="pill bg-[var(--primary)]/10 text-[10px] text-[var(--primary-glow)]">
                        {t.categoryLabel}
                      </span>
                    </td>
                    <td
                      className={`p-2 text-right font-semibold ${
                        t.type === "credit" ? "text-[var(--success)]" : ""
                      }`}
                    >
                      {t.type === "credit" ? "+" : "−"}
                      {formatPKR(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
