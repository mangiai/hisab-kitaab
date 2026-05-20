import { aiCategorizeTransactions } from "@/lib/ai/categorize-transactions";
import { buildDashboard } from "@/lib/csv/aggregate";
import { buildInsights } from "@/lib/csv/insights";
import { buildLiveSpending } from "@/lib/csv/spending-live";
import { enrichAll } from "@/lib/csv/enrich";
import type { NormalizedTransaction } from "@/lib/csv/types";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Background AI categorization after fast save (optional). */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { importId } = await request.json();
    if (!importId) {
      return NextResponse.json({ error: "importId required" }, { status: 400 });
    }

    const { data: rows, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .eq("import_id", importId);

    if (error) throw error;
    if (!rows?.length) {
      return NextResponse.json({ error: "No transactions" }, { status: 404 });
    }

    const transactions = enrichAll(
      rows.map((row) => ({
        date: String(row.transaction_date).slice(0, 10),
        description: String(row.description),
        amount: Number(row.amount),
        type: row.type as "debit" | "credit",
        balance: row.balance != null ? Number(row.balance) : undefined,
        category: (row.category_slug as NormalizedTransaction["category"]) ?? "other",
        categoryLabel: String(row.category_slug ?? "Other"),
        paymentType: (row.payment_type as NormalizedTransaction["paymentType"]) ?? "other",
        paymentLabel: String(row.payment_label ?? "Other"),
        simplifiedDescription: String(row.simplified_description ?? row.description),
        bankCode: "generic",
        dedupeHash: String(row.dedupe_hash),
      })),
    );

    const enhanced = await aiCategorizeTransactions(transactions, {
      onlyUncategorized: true,
    });

    for (const t of enhanced) {
      await supabase
        .from("transactions")
        .update({
          category_slug: t.category,
          category_source: "ai",
          is_trackable: t.isTrackable ?? true,
        })
        .eq("user_id", user.id)
        .eq("dedupe_hash", t.dedupeHash);
    }

    const dashboard = buildDashboard(enhanced);
    const insights = buildInsights(enhanced, dashboard);
    const liveSpending = buildLiveSpending(enhanced);

    return NextResponse.json({
      ok: true,
      transactionCount: enhanced.length,
      dashboard,
      insights,
      liveSpending,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI enrich failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
