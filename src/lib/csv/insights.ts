import type {
  CategorySlug,
  DashboardSummary,
  MonthlySummary,
  NormalizedTransaction,
} from "./types";
import type { PaymentType } from "./payment-type";
import { PAYMENT_TYPE_META } from "./payment-type";

export type SpendingRank = {
  slug: CategorySlug;
  label: string;
  amount: number;
  percentOfExpenses: number;
  transactionCount: number;
};

export type SavingsOpportunity = {
  id: string;
  emoji: string;
  title: string;
  tip: string;
  potentialMonthlySave: number;
  category?: CategorySlug;
};

export type BudgetForecastMonth = {
  month: string;
  label: string;
  projectedIncome: number;
  projectedExpenses: number;
  projectedSavings: number;
};

export type PaymentTypeRank = {
  paymentType: PaymentType;
  label: string;
  emoji: string;
  amountIn: number;
  amountOut: number;
  count: number;
  percentOfOutflow: number;
};

export type InsightsSummary = {
  spendingRanks: SpendingRank[];
  leastSpending: SpendingRank[];
  paymentTypeRanks: PaymentTypeRank[];
  savingsOpportunities: SavingsOpportunity[];
  sixMonthForecast: BudgetForecastMonth[];
  avgMonthlyIncome: number;
  avgMonthlyExpense: number;
  highlightMonth: string | null;
  moneyVibe: string;
};

const EXPENSE_SLUGS: CategorySlug[] = [
  "food",
  "fuel",
  "bills",
  "shopping",
  "health",
  "education",
  "entertainment",
  "subscriptions",
  "investment",
  "transfer",
  "fees",
  "other",
];

export function buildInsights(
  transactions: NormalizedTransaction[],
  dashboard: DashboardSummary,
): InsightsSummary {
  const expenseByCategory = new Map<CategorySlug, { amount: number; count: number; label: string }>();

  for (const tx of transactions) {
    if (tx.type !== "debit") continue;
    if (!EXPENSE_SLUGS.includes(tx.category)) continue;
    const cur = expenseByCategory.get(tx.category) ?? {
      amount: 0,
      count: 0,
      label: tx.categoryLabel,
    };
    cur.amount += tx.amount;
    cur.count += 1;
    expenseByCategory.set(tx.category, cur);
  }

  const totalExpenseDebits = [...expenseByCategory.values()].reduce((s, c) => s + c.amount, 0);

  const spendingRanks: SpendingRank[] = [...expenseByCategory.entries()]
    .map(([slug, v]) => ({
      slug,
      label: v.label,
      amount: round(v.amount),
      percentOfExpenses: totalExpenseDebits > 0 ? round((v.amount / totalExpenseDebits) * 100) : 0,
      transactionCount: v.count,
    }))
    .sort((a, b) => b.amount - a.amount);

  const leastSpending = [...spendingRanks].reverse().slice(0, 4);

  const paymentTypeRanks = buildPaymentTypeRanks(transactions);

  const months = dashboard.monthly.length || 1;
  const avgMonthlyIncome = dashboard.totalIncome / months;
  const avgMonthlyExpense = dashboard.totalExpenses / months;

  const savingsOpportunities = buildSavingsTips(
    spendingRanks,
    transactions,
    avgMonthlyExpense,
    months,
  );

  const sixMonthForecast = buildSixMonthForecast(dashboard.monthly);

  const highlightMonth =
    dashboard.monthly.length > 0
      ? dashboard.monthly.reduce((best, m) => (m.savings > best.savings ? m : best)).month
      : null;

  const moneyVibe = pickMoneyVibe(dashboard.savingsRate, savingsOpportunities.length);

  return {
    spendingRanks,
    leastSpending,
    paymentTypeRanks,
    savingsOpportunities,
    sixMonthForecast,
    avgMonthlyIncome: round(avgMonthlyIncome),
    avgMonthlyExpense: round(avgMonthlyExpense),
    highlightMonth,
    moneyVibe,
  };
}

function buildPaymentTypeRanks(transactions: NormalizedTransaction[]): PaymentTypeRank[] {
  const map = new Map<PaymentType, PaymentTypeRank>();
  let totalOut = 0;

  for (const tx of transactions) {
    const meta = PAYMENT_TYPE_META[tx.paymentType];
    const cur = map.get(tx.paymentType) ?? {
      paymentType: tx.paymentType,
      label: meta.label,
      emoji: meta.emoji,
      amountIn: 0,
      amountOut: 0,
      count: 0,
      percentOfOutflow: 0,
    };
    if (tx.type === "credit") cur.amountIn += tx.amount;
    else {
      cur.amountOut += tx.amount;
      totalOut += tx.amount;
    }
    cur.count += 1;
    map.set(tx.paymentType, cur);
  }

  return [...map.values()]
    .map((r) => ({
      ...r,
      amountIn: round(r.amountIn),
      amountOut: round(r.amountOut),
      percentOfOutflow: totalOut > 0 ? round((r.amountOut / totalOut) * 100) : 0,
    }))
    .sort((a, b) => b.amountOut + b.amountIn - (a.amountOut + a.amountIn));
}

function buildSavingsTips(
  ranks: SpendingRank[],
  transactions: NormalizedTransaction[],
  avgMonthlyExpense: number,
  months: number,
): SavingsOpportunity[] {
  const tips: SavingsOpportunity[] = [];
  const top = ranks[0];

  if (top && top.percentOfExpenses >= 25) {
    const save = round((top.amount / months) * 0.15);
    tips.push({
      id: "trim-top",
      emoji: "✂️",
      title: `Trim ${top.label}`,
      tip: `${top.label} is ${top.percentOfExpenses}% of spending. Cutting 15% frees up monthly cash.`,
      potentialMonthlySave: save,
      category: top.slug,
    });
  }

  const food = ranks.find((r) => r.slug === "food");
  if (food && food.amount > 0) {
    const foodPandaCount = transactions.filter(
      (t) => t.type === "debit" && /FOOD PANDA/i.test(t.description),
    ).length;
    if (foodPandaCount >= 5) {
      tips.push({
        id: "food-delivery",
        emoji: "🍔",
        title: "Food delivery detox",
        tip: `${foodPandaCount} Foodpanda orders detected. Cook 2×/week more — your wallet will thank you.`,
        potentialMonthlySave: round((food.amount / months) * 0.2),
        category: "food",
      });
    }
  }

  const transfer = ranks.find((r) => r.slug === "transfer");
  if (transfer && transfer.percentOfExpenses >= 35) {
    tips.push({
      id: "transfers",
      emoji: "💸",
      title: "Review transfers",
      tip: "Raast & wallet transfers are huge. Batch payments weekly instead of daily impulse sends.",
      potentialMonthlySave: round((transfer.amount / months) * 0.1),
      category: "transfer",
    });
  }

  const fees = ranks.find((r) => r.slug === "fees");
  if (fees && fees.amount > 2000) {
    tips.push({
      id: "fees",
      emoji: "🏦",
      title: "Bank fee check",
      tip: "SMS fees, FED, and charges add up. Ask your bank about fee-free packages.",
      potentialMonthlySave: round(fees.amount / months),
      category: "fees",
    });
  }

  if (tips.length === 0 && avgMonthlyExpense > 0) {
    tips.push({
      id: "steady",
      emoji: "📊",
      title: "Stay consistent",
      tip: "Spending is spread out. Set category caps in your 6-month plan below.",
      potentialMonthlySave: round(avgMonthlyExpense * 0.05),
    });
  }

  return tips.slice(0, 4);
}

function buildSixMonthForecast(history: MonthlySummary[]): BudgetForecastMonth[] {
  const recent = history.slice(-6);
  if (recent.length === 0) return [];

  const avgIncome = recent.reduce((s, m) => s + m.income, 0) / recent.length;
  const avgExpense = recent.reduce((s, m) => s + m.expenses, 0) / recent.length;

  const lastMonth = recent[recent.length - 1].month;
  const [y, m] = lastMonth.split("-").map(Number);
  const forecast: BudgetForecastMonth[] = [];

  for (let i = 1; i <= 6; i++) {
    let month = m + i;
    let year = y;
    while (month > 12) {
      month -= 12;
      year += 1;
    }
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const date = new Date(year, month - 1, 1);
    const label = date.toLocaleDateString("en-PK", { month: "short", year: "numeric" });

    const projectedIncome = round(avgIncome);
    const projectedExpenses = round(avgExpense * 0.95);
    forecast.push({
      month: key,
      label,
      projectedIncome,
      projectedExpenses,
      projectedSavings: round(projectedIncome - projectedExpenses),
    });
  }

  return forecast;
}

function pickMoneyVibe(savingsRate: number, tipCount: number): string {
  if (savingsRate >= 20) return "You're stacking sarmaya energy 📈";
  if (savingsRate >= 10) return "Decent kifayat — small tweaks = big gains";
  if (tipCount >= 3) return "Hisab time — lots of room to optimize";
  return "Let's get this bag under control 💚";
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
