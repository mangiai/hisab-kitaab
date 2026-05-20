import { buildDashboard } from "./aggregate";
import type { BankCode, DashboardSummary, ParseResult } from "./types";
import { parseStatementFile } from "./banks";

export async function parseAndAnalyze(
  file: File,
  bank?: BankCode,
  options?: { fixedCostsMonthly?: number; emergencyBufferMin?: number },
): Promise<{ parse: ParseResult; dashboard: DashboardSummary }> {
  const parse = await parseStatementFile(file, bank);
  const dashboard = buildDashboard(parse.transactions, options);
  return { parse, dashboard };
}
