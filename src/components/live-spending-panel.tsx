"use client";

import { useMemo } from "react";
import type { NormalizedTransaction } from "@/lib/csv/types";
import { buildLiveSpending } from "@/lib/csv/spending-live";
import { enrichAll } from "@/lib/csv/enrich";
import { formatPKR } from "@/lib/format";

type Props = {
  transactions: NormalizedTransaction[];
  /** Re-run when filters change for live feel */
  filterKey?: string;
};

const PULSE_COPY = {
  chill: { label: "Chill burn", color: "var(--success)" },
  watch: { label: "Watch it", color: "var(--gold)" },
  hot: { label: "Burning hot", color: "var(--danger)" },
};

export function LiveSpendingPanel({ transactions, filterKey }: Props) {
  const live = useMemo(() => {
    void filterKey;
    return buildLiveSpending(enrichAll(transactions), 30);
  }, [transactions, filterKey]);

  const pulse = PULSE_COPY[live.pulse];

  return (
    <div className="glass glass-glow border-[var(--accent)]/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">⚡ Live spending (30 days)</h3>
        <span className="pill" style={{ background: `${pulse.color}22`, color: pulse.color }}>
          {pulse.label}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <p className="text-xs text-[var(--muted)]">Daily burn</p>
          <p className="stat-value text-[var(--danger)]">{formatPKR(live.dailyBurnRate)}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted)]">Last 7 days</p>
          <p className="stat-value">{formatPKR(live.last7DaysOutflow)}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted)]">Net flow</p>
          <p
            className={`stat-value ${live.netFlow >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}
          >
            {formatPKR(live.netFlow)}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-[var(--muted)]">By payment type</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {live.byPaymentType
            .filter((p) => p.amountOut > 0 || p.amountIn > 0)
            .slice(0, 8)
            .map((p) => (
              <span
                key={p.paymentType}
                className="pill bg-[var(--bg-elevated)] text-xs"
                title={`${p.count} transactions`}
              >
                {p.emoji} {p.label}:{" "}
                {p.amountOut > 0 ? formatPKR(p.amountOut) : `+${formatPKR(p.amountIn)}`}
              </span>
            ))}
        </div>
      </div>

      {live.topMerchants.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-[var(--muted)]">Top merchants (POS/Card)</p>
          <ul className="mt-2 space-y-1 text-sm">
            {live.topMerchants.slice(0, 5).map((m) => (
              <li key={m.name} className="flex justify-between gap-2">
                <span className="truncate text-[var(--muted)]">{m.name}</span>
                <span className="shrink-0 font-semibold">{formatPKR(m.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
