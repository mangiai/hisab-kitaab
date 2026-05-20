"use client";

import type { DashboardSummary, StatementMeta, NormalizedTransaction } from "@/lib/csv/types";
import type { InsightsSummary } from "@/lib/csv/insights";
import type { LiveSpendingSnapshot } from "@/lib/csv/spending-live";
import type { AiGoalsResult } from "@/lib/ai/goals";
import { formatMonth, formatPKR, formatPercent } from "@/lib/format";
import { InsightsPanel } from "./insights-panel";
import { LiveSpendingPanel } from "./live-spending-panel";
import { PaymentTypePanel } from "./payment-type-panel";
import { AiGoalsPanel } from "./ai-goals-panel";
import { FlowCharts } from "./flow-charts";
import { AccountsSummaryBar } from "./accounts-summary-bar";
import type { MergedAccountChip } from "@/lib/storage/store";

type Props = {
  data: DashboardSummary;
  insights: InsightsSummary;
  liveSpending?: LiveSpendingSnapshot;
  transactions?: NormalizedTransaction[];
  accountsIncluded?: MergedAccountChip[];
  aiGoals?: AiGoalsResult | null;
  meta?: StatementMeta;
  onAiGoalsLoaded?: (goals: AiGoalsResult) => void;
};

export function DashboardView({
  data,
  insights,
  transactions = [],
  accountsIncluded = [],
  aiGoals,
  meta,
  onAiGoalsLoaded,
}: Props) {
  const inv = data.investmentCapacity;
  const hasInvest = inv.high > 0;

  return (
    <div className="space-y-5">
      {meta && (
        <div className="glass flex flex-wrap items-center gap-2 text-sm">
          <span className="pill bg-[var(--primary)]/15">{meta.bankName}</span>
          {meta.accountNumber && (
            <span className="text-[var(--muted)]">···{meta.accountNumber.slice(-4)}</span>
          )}
          {meta.openingBalance !== undefined && meta.closingBalance !== undefined && (
            <span className="text-[var(--muted)]">
              {formatPKR(meta.openingBalance)} → {formatPKR(meta.closingBalance)}
            </span>
          )}
        </div>
      )}

      {accountsIncluded.length > 1 && (
        <AccountsSummaryBar
          chips={accountsIncluded}
          totalIncome={data.totalIncome}
          totalExpenses={data.totalExpenses}
        />
      )}

      {transactions.length > 0 && <FlowCharts transactions={transactions} />}

      {transactions.length > 0 && (
        <LiveSpendingPanel transactions={transactions} filterKey={String(transactions.length)} />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total income" value={formatPKR(data.totalIncome)} glow />
        <StatCard label="Total expenses" value={formatPKR(data.totalExpenses)} />
        <StatCard
          label="Net savings"
          value={formatPKR(data.netSavings)}
          positive={data.netSavings >= 0}
        />
        <StatCard label="Savings rate" value={formatPercent(data.savingsRate)} />
      </div>

      <div className="glass glass-glow border-[var(--primary)]/30">
        <p className="text-sm font-semibold text-[var(--muted)]">Sarmaya — investment capacity</p>
        {hasInvest ? (
          <p className="mt-2 text-3xl font-extrabold gradient-text">
            {formatPKR(inv.low)} – {formatPKR(inv.high)}
          </p>
        ) : (
          <p className="mt-2 text-xl font-bold text-[var(--muted)]">Build buffer first</p>
        )}
        <p className="mt-2 text-sm text-[var(--muted)]">{inv.explanation}</p>
      </div>

      {insights.paymentTypeRanks.length > 0 && (
        <PaymentTypePanel ranks={insights.paymentTypeRanks} />
      )}

      {transactions.length > 0 && (
        <AiGoalsPanel
          transactions={transactions}
          cached={aiGoals}
          onLoaded={onAiGoalsLoaded}
        />
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="glass">
          <h3 className="font-bold">Monthly hisab</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)]">
                  <th className="pb-2">Month</th>
                  <th className="pb-2">In</th>
                  <th className="pb-2">Out</th>
                  <th className="pb-2">Save</th>
                </tr>
              </thead>
              <tbody>
                {data.monthly.map((m) => (
                  <tr key={m.month} className="border-t border-[var(--border)]">
                    <td className="py-2">{formatMonth(m.month)}</td>
                    <td className="py-2 text-[var(--success)]">{formatPKR(m.income)}</td>
                    <td className="py-2">{formatPKR(m.expenses)}</td>
                    <td
                      className={`py-2 font-semibold ${
                        m.savings >= 0 ? "text-[var(--primary-glow)]" : "text-[var(--danger)]"
                      }`}
                    >
                      {formatPKR(m.savings)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <InsightsPanel insights={insights} />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  glow,
  positive,
}: {
  label: string;
  value: string;
  glow?: boolean;
  positive?: boolean;
}) {
  return (
    <div className={`glass ${glow ? "glass-glow" : ""}`}>
      <p className="text-xs font-medium text-[var(--muted)]">{label}</p>
      <p
        className={`stat-value mt-1 ${
          positive === true
            ? "text-[var(--primary-glow)]"
            : positive === false
              ? "text-[var(--danger)]"
              : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}
