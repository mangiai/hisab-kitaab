import { buildInsights } from "@/lib/csv/insights";
import { buildDashboard } from "@/lib/csv/aggregate";
import { enrichAll } from "@/lib/csv/enrich";
import { buildLiveSpending } from "@/lib/csv/spending-live";
import { generateAiGoals } from "@/lib/ai/goals";
import type { NormalizedTransaction } from "@/lib/csv/types";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const raw = body.transactions as NormalizedTransaction[];
    if (!Array.isArray(raw) || raw.length === 0) {
      return NextResponse.json({ error: "No transactions provided" }, { status: 400 });
    }

    const transactions = enrichAll(raw);
    const dashboard = buildDashboard(transactions);
    const insights = buildInsights(transactions, dashboard);
    const live = buildLiveSpending(transactions);
    const result = await generateAiGoals({ dashboard, insights, live });

    return NextResponse.json({ ...result, live, paymentTypeRanks: insights.paymentTypeRanks });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI goals failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
