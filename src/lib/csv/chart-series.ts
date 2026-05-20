import type { NormalizedTransaction } from "./types";

export type FlowPoint = {
  key: string;
  label: string;
  credit: number;
  debit: number;
  net: number;
};

export function buildMonthlyFlow(transactions: NormalizedTransaction[]): FlowPoint[] {
  const map = new Map<string, { credit: number; debit: number }>();

  for (const tx of transactions) {
    const key = tx.date.slice(0, 7);
    const cur = map.get(key) ?? { credit: 0, debit: 0 };
    if (tx.type === "credit") cur.credit += tx.amount;
    else cur.debit += tx.amount;
    map.set(key, cur);
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({
      key,
      label: formatMonthLabel(key),
      credit: round(v.credit),
      debit: round(v.debit),
      net: round(v.credit - v.debit),
    }));
}

export function buildDailyFlow(
  transactions: NormalizedTransaction[],
  maxDays = 90,
): FlowPoint[] {
  const map = new Map<string, { credit: number; debit: number }>();

  for (const tx of transactions) {
    const cur = map.get(tx.date) ?? { credit: 0, debit: 0 };
    if (tx.type === "credit") cur.credit += tx.amount;
    else cur.debit += tx.amount;
    map.set(tx.date, cur);
  }

  const sorted = [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  const trimmed = sorted.length > maxDays ? sorted.slice(-maxDays) : sorted;

  return trimmed.map(([key, v]) => ({
    key,
    label: formatDayLabel(key),
    credit: round(v.credit),
    debit: round(v.debit),
    net: round(v.credit - v.debit),
  }));
}

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-PK", {
    month: "short",
    year: "2-digit",
  });
}

function formatDayLabel(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-PK", { day: "numeric", month: "short" });
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
