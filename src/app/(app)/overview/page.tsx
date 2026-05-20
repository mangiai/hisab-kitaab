"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { DashboardView } from "@/components/dashboard-view";
import type { AiGoalsResult } from "@/lib/ai/goals";
import type { DashboardSummary } from "@/lib/csv/types";
import type { InsightsSummary } from "@/lib/csv/insights";
import type { LiveSpendingSnapshot } from "@/lib/csv/spending-live";
import type { NormalizedTransaction } from "@/lib/csv/types";
import type { MergedAccountChip } from "@/lib/storage/store";
import { formatPKR } from "@/lib/format";

type DashboardPayload = {
  accounts: { id: string; name: string; bankLabel: string }[];
  dashboard: DashboardSummary;
  insights: InsightsSummary;
  liveSpending: LiveSpendingSnapshot;
  transactions: NormalizedTransaction[];
  accountsIncluded: MergedAccountChip[];
  empty?: boolean;
};

export default function OverviewPage() {
  const [filter, setFilter] = useState<string>("all");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiGoals, setAiGoals] = useState<AiGoalsResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/dashboard?account=${filter}`);
    const json = await res.json();
    setLoading(false);
    if (res.ok && !json.empty) setData(json as DashboardPayload);
    else setData(null);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const displayBalance = data?.dashboard.netSavings ?? 0;
  const accountCount = data?.accounts.length ?? 0;
  const recent = data?.transactions.slice(0, 8) ?? [];

  return (
    <>
      <PageHeader
        title="Overview"
        description="Welcome back — here's what's happening with your accounts."
      />

      {!loading && !data && (
        <div className="bento bento-glow mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary)]/20 text-2xl">
              📤
            </span>
            <div>
              <h2 className="font-bold">Unlock your spending insights</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Upload your first bank statement (CSV or Excel). HBL, Meezan, UBL, Faysal & more.
              </p>
            </div>
          </div>
          <Link href="/upload" className="btn-primary shrink-0 text-center">
            Upload now →
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bento bento-hero">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200/80">
                Total balance
              </p>
              <p className="mt-2 text-3xl font-extrabold">
                {loading ? "…" : formatPKR(displayBalance)}
              </p>
              <p className="mt-1 text-sm text-emerald-100/70">
                Across {accountCount || "—"} account{accountCount === 1 ? "" : "s"}
              </p>
            </div>
            {data?.accounts[0] && (
              <div className="bento bento-glow">
                <p className="text-xs font-semibold text-[var(--muted)]">{data.accounts[0].name}</p>
                <p className="mt-2 text-2xl font-extrabold">{formatPKR(displayBalance)}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-[var(--primary-glow)]">
                  {data.accounts[0].bankLabel}
                </p>
              </div>
            )}
          </div>

          {data && (
            <div className="flex justify-end">
              <select
                className="input-field w-full max-w-[220px]"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All accounts</option>
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="bento">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">Recent transactions</h2>
              <Link href="/transactions" className="text-sm font-semibold text-[var(--accent)]">
                View all →
              </Link>
            </div>
            {loading && (
              <p className="py-8 text-center text-sm text-[var(--muted)] animate-pulse">
                Loading your kitaab…
              </p>
            )}
            {!loading && recent.length === 0 && (
              <p className="py-8 text-center text-sm text-[var(--muted)]">No transactions yet.</p>
            )}
            {!loading && recent.length > 0 && (
              <ul className="divide-y divide-[var(--border)]">
                {recent.map((t) => (
                  <li
                    key={t.dedupeHash + t.date}
                    className="flex items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {t.simplifiedDescription || t.description}
                      </p>
                      <p className="text-xs text-[var(--muted)]">{t.date}</p>
                    </div>
                    <span
                      className={`shrink-0 font-bold ${
                        t.type === "credit" ? "text-[var(--success)]" : ""
                      }`}
                    >
                      {t.type === "credit" ? "+" : "−"}
                      {formatPKR(t.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!loading && data && (
            <DashboardView
              data={data.dashboard}
              insights={data.insights}
              liveSpending={data.liveSpending}
              transactions={data.transactions}
              accountsIncluded={data.accountsIncluded}
              aiGoals={aiGoals}
              onAiGoalsLoaded={setAiGoals}
            />
          )}
        </div>

        <aside className="space-y-4">
          <div className="bento bento-accent">
            <span className="sticker">Getting started</span>
            <p className="mt-3 text-sm text-[var(--muted)]">
              Drop a CSV or XLSX from your bank — we parse, categorize, and save to Supabase.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/upload" className="btn-primary text-center text-sm">
                Upload statement
              </Link>
              <Link href="/transactions" className="btn-ghost text-center text-sm">
                Manual entry (soon)
              </Link>
            </div>
          </div>
          <div className="bento">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
              Pro tip
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              We support <strong className="text-[var(--text)]">.csv</strong> and{" "}
              <strong className="text-[var(--text)]">.xlsx</strong> — Kepto often skips Excel; we
              don't.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
