import { getAccounts } from "@/lib/db/accounts";
import { loadTransactionsForAccounts } from "@/lib/db/save-import";
import { buildDashboard } from "@/lib/csv/aggregate";
import { buildInsights } from "@/lib/csv/insights";
import { buildLiveSpending } from "@/lib/csv/spending-live";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const accountFilter = searchParams.get("account") ?? "all";

    const accounts = await getAccounts(supabase, user.id);
    const accountIds =
      accountFilter === "all"
        ? accounts.map((a) => a.id)
        : accounts.filter((a) => a.id === accountFilter).map((a) => a.id);

    const transactions = await loadTransactionsForAccounts(supabase, user.id, accountIds);

    if (transactions.length === 0) {
      return NextResponse.json({
        accounts,
        transactions: [],
        accountsIncluded: [],
        empty: true,
      });
    }

    const dashboard = buildDashboard(transactions);
    const insights = buildInsights(transactions, dashboard);
    const liveSpending = buildLiveSpending(transactions);

    const { data: txRows } = await supabase
      .from("transactions")
      .select("bank_account_id")
      .eq("user_id", user.id)
      .in("bank_account_id", accountIds);

    const counts = new Map<string, number>();
    for (const row of txRows ?? []) {
      const id = row.bank_account_id as string;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }

    const accountsIncluded = accounts
      .filter((a) => accountIds.includes(a.id))
      .map((a) => ({
        accountId: a.id,
        name: a.name,
        bankLabel: a.bankLabel,
        color: a.color,
        transactionCount: counts.get(a.id) ?? 0,
      }));

    return NextResponse.json({
      accounts,
      dashboard,
      insights,
      liveSpending,
      transactions,
      transactionCount: transactions.length,
      accountsIncluded,
      empty: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
