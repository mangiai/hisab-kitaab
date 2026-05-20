"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { NormalizedTransaction } from "@/lib/csv/types";
import { buildDailyFlow, buildMonthlyFlow } from "@/lib/csv/chart-series";
import { formatPKR } from "@/lib/format";

type Props = {
  transactions: NormalizedTransaction[];
};

type View = "month" | "day";

export function FlowCharts({ transactions }: Props) {
  const [view, setView] = useState<View>("month");

  const monthly = useMemo(() => buildMonthlyFlow(transactions), [transactions]);
  const daily = useMemo(() => buildDailyFlow(transactions, 90), [transactions]);
  const data = view === "month" ? monthly : daily;

  if (data.length === 0) return null;

  return (
    <div className="glass">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold">📈 Credit vs debit</h3>
          <p className="text-xs text-[var(--muted)]">
            {view === "month" ? "Month-wise flow" : "Last 90 days · day-wise"}
          </p>
        </div>
        <div className="flex rounded-full border border-[var(--border)] p-0.5">
          <button
            type="button"
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              view === "month"
                ? "bg-[var(--primary)] text-[#022c22]"
                : "text-[var(--muted)]"
            }`}
            onClick={() => setView("month")}
          >
            Monthly
          </button>
          <button
            type="button"
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              view === "day" ? "bg-[var(--primary)] text-[#022c22]" : "text-[var(--muted)]"
            }`}
            onClick={() => setView("day")}
          >
            Daily
          </button>
        </div>
      </div>

      <div className="mt-4 h-72 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
            <XAxis
              dataKey="label"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              tickLine={false}
              interval={view === "day" ? "preserveStartEnd" : 0}
              angle={view === "day" ? -35 : 0}
              textAnchor={view === "day" ? "end" : "middle"}
              height={view === "day" ? 50 : 30}
            />
            <YAxis
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              tickLine={false}
              tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              width={48}
            />
            <Tooltip content={<FlowTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              formatter={(value) => (
                <span style={{ color: value === "Credit" ? "#4ade80" : "#f87171" }}>{value}</span>
              )}
            />
            <Line
              type="monotone"
              dataKey="credit"
              name="Credit"
              stroke="#4ade80"
              strokeWidth={2.5}
              dot={data.length <= 12 ? { r: 3, fill: "#4ade80" } : false}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="debit"
              name="Debit"
              stroke="#f87171"
              strokeWidth={2.5}
              dot={data.length <= 12 ? { r: 3, fill: "#f87171" } : false}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--muted)]">
        <span>
          <span className="inline-block h-2 w-2 rounded-full bg-[#4ade80]" /> Credit (in)
        </span>
        <span>
          <span className="inline-block h-2 w-2 rounded-full bg-[#f87171]" /> Debit (out)
        </span>
      </div>
    </div>
  );
}

function FlowTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const credit = payload.find((p) => p.name === "Credit")?.value ?? 0;
  const debit = payload.find((p) => p.name === "Debit")?.value ?? 0;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-sm shadow-xl">
      <p className="font-semibold">{label}</p>
      <p className="text-[var(--success)]">Credit: {formatPKR(credit)}</p>
      <p className="text-[var(--danger)]">Debit: {formatPKR(debit)}</p>
      <p className="mt-1 border-t border-[var(--border)] pt-1 text-[var(--muted)]">
        Net: {formatPKR(credit - debit)}
      </p>
    </div>
  );
}
