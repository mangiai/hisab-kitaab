"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { InsightsPanel } from "@/components/insights-panel";
import type { InsightsSummary } from "@/lib/csv/insights";
import { formatPKR, formatPercent } from "@/lib/format";

const PERIODS = [
  { value: "30", label: "30 Days" },
  { value: "90", label: "3 Months" },
  { value: "180", label: "6 Months" },
  { value: "365", label: "1 Year" },
  { value: "all", label: "All Time" },
];

export default function InsightsPage() {
  const [period, setPeriod] = useState("30");
  const [insights, setInsights] = useState<InsightsSummary | null>(null);
  const [income, setIncome] = useState(0);
  const [expense, setExpense] = useState(0);
  const [savingsRate, setSavingsRate] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/dashboard?account=all");
    const json = await res.json();
    setLoading(false);
    if (res.ok && !json.empty) {
      setInsights(json.insights);
      setIncome(json.dashboard.totalIncome);
      setExpense(json.dashboard.totalExpenses);
      setSavingsRate(json.dashboard.savingsRate);
    } else {
      setInsights(null);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, period]);

  return (
    <>
      <PageHeader title="Insights" description="Analysis for your statements — the real tea on your bag.">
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

      {loading && (
        <p className="bento animate-pulse py-12 text-center text-[var(--muted)]">Crunching numbers…</p>
      )}

      {!loading && !insights && (
        <div className="bento bento-accent text-center py-12">
          <p className="text-4xl">📊</p>
          <p className="mt-4 text-[var(--muted)]">Upload statements to unlock insights.</p>
          <Link href="/upload" className="btn-primary mt-6 inline-block">
            Upload CSV / XLSX
          </Link>
        </div>
      )}

      {!loading && insights && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="bento bento-glow border-emerald-500/20 bg-emerald-500/10">
              <p className="text-xs font-bold uppercase text-emerald-300/80">Total income</p>
              <p className="mt-2 text-2xl font-extrabold text-[var(--success)]">{formatPKR(income)}</p>
            </div>
            <div className="bento border-pink-500/20 bg-pink-500/10">
              <p className="text-xs font-bold uppercase text-pink-300/80">Total spending</p>
              <p className="mt-2 text-2xl font-extrabold text-pink-200">{formatPKR(expense)}</p>
            </div>
            <div className="bento bento-glow">
              <p className="text-xs font-bold uppercase text-[var(--muted)]">Savings rate</p>
              <p className="mt-2 text-2xl font-extrabold text-[var(--primary-glow)]">
                {savingsRate != null ? formatPercent(savingsRate) : "N/A"}
              </p>
            </div>
          </div>
          <InsightsPanel insights={insights} />
        </div>
      )}
    </>
  );
}
