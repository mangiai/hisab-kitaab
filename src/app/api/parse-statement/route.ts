import type { ImportPeriod } from "@/lib/constants";
import { buildInsights } from "@/lib/csv/insights";
import { buildLiveSpending } from "@/lib/csv/spending-live";
import { filterTransactionsByPeriod } from "@/lib/csv/filter-period";
import { parseAndAnalyze } from "@/lib/csv/parse-statement";
import { buildDashboard } from "@/lib/csv/aggregate";
import type { BankCode } from "@/lib/csv/types";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Fast parse: rules + payment types only. AI runs after save (optional). */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const bank = formData.get("bank") as BankCode | null;
    const importPeriod = (formData.get("importPeriod") as ImportPeriod) || "all_available";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 422 });
    }

    const { parse } = await parseAndAnalyze(
      file,
      bank && bank !== "generic" ? bank : undefined,
    );

    const transactions = filterTransactionsByPeriod(parse.transactions, importPeriod);
    const dashboard = buildDashboard(transactions);
    const insights = buildInsights(transactions, dashboard);
    const liveSpending = buildLiveSpending(transactions);

    return NextResponse.json({
      meta: parse.meta,
      warnings: parse.warnings,
      transactionCount: transactions.length,
      transactions,
      dashboard,
      insights,
      liveSpending,
      importPeriod,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Parse failed";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
