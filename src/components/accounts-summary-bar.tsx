"use client";

import type { MergedAccountChip } from "@/lib/storage/store";
import { formatPKR } from "@/lib/format";

type Props = {
  chips: MergedAccountChip[];
  totalIncome: number;
  totalExpenses: number;
};

export function AccountsSummaryBar({ chips, totalIncome, totalExpenses }: Props) {
  if (chips.length <= 1) return null;

  return (
    <div className="glass">
      <p className="text-sm font-bold">
        {chips.length} accounts combined
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((c) => (
          <span
            key={c.accountId}
            className="pill text-xs"
            style={{ background: `${c.color}22`, borderColor: `${c.color}44` }}
          >
            {c.name} · {c.bankLabel} · {c.transactionCount} txns
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs text-[var(--muted)]">
        Combined in + out:{" "}
        <span className="text-[var(--success)]">{formatPKR(totalIncome)}</span>
        {" / "}
        <span className="text-[var(--danger)]">{formatPKR(totalExpenses)}</span>
      </p>
    </div>
  );
}
