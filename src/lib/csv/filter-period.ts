import type { ImportPeriod } from "@/lib/constants";
import type { NormalizedTransaction } from "./types";

export function filterTransactionsByPeriod(
  transactions: NormalizedTransaction[],
  period: ImportPeriod,
): NormalizedTransaction[] {
  if (period === "all_available" || transactions.length === 0) {
    return transactions;
  }

  const dates = transactions.map((t) => t.date).sort();
  const latest = dates[dates.length - 1];
  const [y, m, d] = latest.split("-").map(Number);
  const end = new Date(y, m - 1, d);
  const start = new Date(end);

  if (period === "last_month") {
    start.setMonth(start.getMonth() - 1);
    start.setDate(1);
    const endMonth = new Date(y, m - 1, 0);
    return transactions.filter((t) => {
      const dt = new Date(t.date + "T12:00:00");
      return dt >= start && dt <= endMonth;
    });
  }

  if (period === "last_6_months") {
    start.setMonth(start.getMonth() - 6);
    return transactions.filter((t) => t.date >= formatIso(start) && t.date <= latest);
  }

  if (period === "last_year") {
    start.setFullYear(start.getFullYear() - 1);
    return transactions.filter((t) => t.date >= formatIso(start) && t.date <= latest);
  }

  return transactions;
}

function formatIso(d: Date) {
  return d.toISOString().slice(0, 10);
}
