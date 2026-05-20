export type InvestmentInput = {
  totalIncome: number;
  totalExpenses: number;
  fixedCostsMonthly?: number;
  emergencyBufferMin?: number;
  months?: number;
};

export function computeInvestmentCapacity(input: InvestmentInput) {
  const months = input.months ?? 1;
  const monthlyIncome = input.totalIncome / months;
  const monthlyExpenses = input.totalExpenses / months;
  const fixedCosts = input.fixedCostsMonthly ?? 0;
  const bufferMin = input.emergencyBufferMin ?? 0;
  const autoBuffer = monthlyExpenses * 0.1 * 3;
  const emergencyBuffer = Math.max(bufferMin, autoBuffer);

  const disposable = monthlyIncome - monthlyExpenses - fixedCosts;
  const safeAmount = Math.max(0, disposable - emergencyBuffer);
  const low = Math.round(safeAmount * 0.7);
  const high = Math.round(safeAmount * 0.9);

  const explanation =
    `Based on avg monthly income Rs. ${fmt(monthlyIncome)} and expenses Rs. ${fmt(monthlyExpenses)}, ` +
    `after fixed costs Rs. ${fmt(fixedCosts)} and emergency buffer Rs. ${fmt(emergencyBuffer)}.`;

  return {
    low,
    high,
    safeAmount: Math.round(safeAmount),
    disposable: Math.round(disposable),
    explanation,
  };
}

function fmt(n: number) {
  return n.toLocaleString("en-PK", { maximumFractionDigits: 0 });
}
