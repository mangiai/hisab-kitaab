import type { NormalizedTransaction } from "./types";
import type { PaymentType } from "./payment-type";
import { PAYMENT_TYPE_META } from "./payment-type";

export type PaymentTypeStat = {
  paymentType: PaymentType;
  label: string;
  emoji: string;
  amountIn: number;
  amountOut: number;
  count: number;
  percentOfOutflow: number;
};

export type LiveSpendingSnapshot = {
  asOf: string;
  periodDays: number;
  totalOutflow: number;
  totalInflow: number;
  netFlow: number;
  dailyBurnRate: number;
  transactionCount: number;
  byPaymentType: PaymentTypeStat[];
  last7DaysOutflow: number;
  last30DaysOutflow: number;
  topMerchants: { name: string; amount: number; count: number }[];
  pulse: "chill" | "watch" | "hot";
};

export function buildLiveSpending(
  transactions: NormalizedTransaction[],
  periodDays = 30,
): LiveSpendingSnapshot {
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - periodDays);
  const cutoff7 = new Date(now);
  cutoff7.setDate(cutoff7.getDate() - 7);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  const cutoff7Str = cutoff7.toISOString().slice(0, 10);

  const recent = transactions.filter((t) => t.date >= cutoffStr);

  let totalOutflow = 0;
  let totalInflow = 0;
  let last7DaysOutflow = 0;
  let last30DaysOutflow = 0;

  const byType = new Map<PaymentType, PaymentTypeStat>();
  const merchants = new Map<string, { amount: number; count: number }>();

  for (const tx of recent) {
    if (tx.type === "debit") {
      totalOutflow += tx.amount;
      last30DaysOutflow += tx.amount;
      if (tx.date >= cutoff7Str) last7DaysOutflow += tx.amount;

      const cur = byType.get(tx.paymentType) ?? initStat(tx.paymentType);
      cur.amountOut += tx.amount;
      cur.count += 1;
      byType.set(tx.paymentType, cur);

      if (["pos", "card"].includes(tx.paymentType) || tx.category === "food") {
        const key = tx.simplifiedDescription || tx.description.slice(0, 40);
        const m = merchants.get(key) ?? { amount: 0, count: 0 };
        m.amount += tx.amount;
        m.count += 1;
        merchants.set(key, m);
      }
    } else {
      totalInflow += tx.amount;
      const cur = byType.get(tx.paymentType) ?? initStat(tx.paymentType);
      cur.amountIn += tx.amount;
      cur.count += 1;
      byType.set(tx.paymentType, cur);
    }
  }

  const byPaymentType = [...byType.values()]
    .map((s) => ({
      ...s,
      percentOfOutflow: totalOutflow > 0 ? round((s.amountOut / totalOutflow) * 100) : 0,
    }))
    .sort((a, b) => b.amountOut + b.amountIn - (a.amountOut + a.amountIn));

  const topMerchants = [...merchants.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  const dailyBurnRate = periodDays > 0 ? totalOutflow / periodDays : 0;
  const netFlow = totalInflow - totalOutflow;

  let pulse: LiveSpendingSnapshot["pulse"] = "chill";
  const weekBurn = last7DaysOutflow / 7;
  if (weekBurn > dailyBurnRate * 1.35 && dailyBurnRate > 0) pulse = "hot";
  else if (weekBurn > dailyBurnRate * 1.1) pulse = "watch";

  return {
    asOf: now.toISOString(),
    periodDays,
    totalOutflow: round(totalOutflow),
    totalInflow: round(totalInflow),
    netFlow: round(netFlow),
    dailyBurnRate: round(dailyBurnRate),
    transactionCount: recent.length,
    byPaymentType,
    last7DaysOutflow: round(last7DaysOutflow),
    last30DaysOutflow: round(last30DaysOutflow),
    topMerchants,
    pulse,
  };
}

function initStat(paymentType: PaymentType): PaymentTypeStat {
  const meta = PAYMENT_TYPE_META[paymentType];
  return {
    paymentType,
    label: meta.label,
    emoji: meta.emoji,
    amountIn: 0,
    amountOut: 0,
    count: 0,
    percentOfOutflow: 0,
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
