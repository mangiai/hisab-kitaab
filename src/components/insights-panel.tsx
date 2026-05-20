"use client";

import type { InsightsSummary } from "@/lib/csv/insights";
import { formatPKR } from "@/lib/format";

type Props = { insights: InsightsSummary };

export function InsightsPanel({ insights }: Props) {
  return (
    <div className="space-y-4">
      <div className="glass glass-glow">
        <p className="pill bg-[var(--primary)]/15 text-[var(--primary-glow)]">✨ {insights.moneyVibe}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs text-[var(--muted)]">Avg monthly income</p>
            <p className="stat-value text-[var(--success)]">{formatPKR(insights.avgMonthlyIncome)}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--muted)]">Avg monthly spend</p>
            <p className="stat-value">{formatPKR(insights.avgMonthlyExpense)}</p>
          </div>
        </div>
      </div>

      <div className="glass">
        <h3 className="font-bold">🔥 Where you spend most</h3>
        <div className="mt-4 space-y-3">
          {insights.spendingRanks.slice(0, 5).map((r) => (
            <div key={r.slug}>
              <div className="flex justify-between text-sm">
                <span>{r.label}</span>
                <span className="font-semibold">{formatPKR(r.amount)}</span>
              </div>
              <div className="bar-track mt-1">
                <div className="bar-fill" style={{ width: `${Math.min(r.percentOfExpenses, 100)}%` }} />
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {r.percentOfExpenses}% · {r.transactionCount} txns
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="glass">
        <h3 className="font-bold">🌱 Lowest spend areas</h3>
        <ul className="mt-3 space-y-2">
          {insights.leastSpending.map((r) => (
            <li key={r.slug} className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">{r.label}</span>
              <span>{formatPKR(r.amount)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="glass border-[var(--gold)]/30">
        <h3 className="font-bold">💡 Kifayat — what you could save</h3>
        <div className="mt-3 space-y-3">
          {insights.savingsOpportunities.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3"
            >
              <p className="font-semibold">
                {s.emoji} {s.title}
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">{s.tip}</p>
              <p className="mt-2 text-sm font-bold text-[var(--gold)]">
                ~{formatPKR(s.potentialMonthlySave)}/mo possible
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="glass">
        <h3 className="font-bold">📅 Next 6 months — budget forecast</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Based on your last {insights.sixMonthForecast.length > 0 ? "months" : "—"} of data (5% expense trim applied)
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)]">
                <th className="pb-2">Month</th>
                <th className="pb-2">Income</th>
                <th className="pb-2">Budget</th>
                <th className="pb-2">Save</th>
              </tr>
            </thead>
            <tbody>
              {insights.sixMonthForecast.map((m) => (
                <tr key={m.month} className="border-t border-[var(--border)]">
                  <td className="py-2 font-medium">{m.label}</td>
                  <td className="py-2 text-[var(--success)]">{formatPKR(m.projectedIncome)}</td>
                  <td className="py-2">{formatPKR(m.projectedExpenses)}</td>
                  <td
                    className={`py-2 font-semibold ${
                      m.projectedSavings >= 0 ? "text-[var(--primary-glow)]" : "text-[var(--danger)]"
                    }`}
                  >
                    {formatPKR(m.projectedSavings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
