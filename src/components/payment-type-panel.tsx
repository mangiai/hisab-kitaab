"use client";

import type { PaymentTypeRank } from "@/lib/csv/insights";
import { formatPKR } from "@/lib/format";

type Props = { ranks: PaymentTypeRank[] };

export function PaymentTypePanel({ ranks }: Props) {
  const outflows = ranks.filter((r) => r.amountOut > 0).sort((a, b) => b.amountOut - a.amountOut);
  const inflows = ranks.filter((r) => r.amountIn > 0).sort((a, b) => b.amountIn - a.amountIn);

  return (
    <div className="glass">
      <h3 className="font-bold">💸 Payment deep dive</h3>
      <p className="mt-1 text-xs text-[var(--muted)]">
        Transfers · inward · POS · card · wallets — separated from food/fuel categories
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Money out</p>
          <div className="mt-2 space-y-3">
            {outflows.map((r) => (
              <PaymentRow key={r.paymentType} rank={r} mode="out" />
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Money in</p>
          <div className="mt-2 space-y-3">
            {inflows.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">—</p>
            ) : (
              inflows.map((r) => <PaymentRow key={r.paymentType} rank={r} mode="in" />)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PaymentRow({ rank, mode }: { rank: PaymentTypeRank; mode: "in" | "out" }) {
  const amount = mode === "out" ? rank.amountOut : rank.amountIn;
  const pct = mode === "out" ? rank.percentOfOutflow : 0;

  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>
          {rank.emoji} {rank.label}
          <span className="ml-1 text-[var(--muted)]">({rank.count})</span>
        </span>
        <span className="font-semibold">{formatPKR(amount)}</span>
      </div>
      {mode === "out" && pct > 0 && (
        <div className="bar-track mt-1">
          <div className="bar-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
      )}
    </div>
  );
}
