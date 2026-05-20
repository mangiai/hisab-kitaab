import type {
  CategoryBreakdown,
  CategorySlug,
  DashboardSummary,
  MonthlySummary,
  NormalizedTransaction,
} from "./types";
import { computeInvestmentCapacity } from "./investment";

export function buildDashboard(
  transactions: NormalizedTransaction[],
  options?: { fixedCostsMonthly?: number; emergencyBufferMin?: number },
): DashboardSummary {
  const monthlyMap = new Map<string, { income: number; expenses: number }>();
  const categoryMap = new Map<CategorySlug, CategoryBreakdown>();

  let totalIncome = 0;
  let totalExpenses = 0;

  for (const tx of transactions) {
    const month = tx.date.slice(0, 7);
    if (!monthlyMap.has(month)) {
      monthlyMap.set(month, { income: 0, expenses: 0 });
    }
    const m = monthlyMap.get(month)!;

    if (tx.type === "credit") {
      m.income += tx.amount;
      totalIncome += tx.amount;
    } else {
      m.expenses += tx.amount;
      totalExpenses += tx.amount;
    }

    const existing = categoryMap.get(tx.category) ?? {
      slug: tx.category,
      label: tx.categoryLabel,
      amount: 0,
      count: 0,
    };
    existing.amount += tx.amount;
    existing.count += 1;
    categoryMap.set(tx.category, existing);
  }

  const monthly: MonthlySummary[] = [...monthlyMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, { income, expenses }]) => {
      const savings = income - expenses;
      const savingsRate = income > 0 ? (savings / income) * 100 : 0;
      return {
        month,
        income: round(income),
        expenses: round(expenses),
        savings: round(savings),
        savingsRate: round(savingsRate),
      };
    });

  const categories = [...categoryMap.values()]
    .sort((a, b) => b.amount - a.amount)
    .map((c) => ({ ...c, amount: round(c.amount) }));

  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  const monthCount = monthlyMap.size || 1;
  const investmentCapacity = computeInvestmentCapacity({
    totalIncome,
    totalExpenses,
    months: monthCount,
    fixedCostsMonthly: options?.fixedCostsMonthly ?? 0,
    emergencyBufferMin: options?.emergencyBufferMin ?? 0,
  });

  return {
    totalIncome: round(totalIncome),
    totalExpenses: round(totalExpenses),
    netSavings: round(netSavings),
    savingsRate: round(savingsRate),
    transactionCount: transactions.length,
    monthly,
    categories,
    investmentCapacity,
  };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
