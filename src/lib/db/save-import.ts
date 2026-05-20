import type { ImportPeriod } from "@/lib/constants";
import type { ParseApiResponse } from "@/lib/api-types";
import type { NormalizedTransaction } from "@/lib/csv/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function saveImportToDb(
  supabase: SupabaseClient,
  userId: string,
  bankAccountId: string,
  fileName: string,
  importPeriod: ImportPeriod,
  payload: ParseApiResponse,
) {
  const { data: imp, error: impErr } = await supabase
    .from("imports")
    .insert({
      user_id: userId,
      bank_account_id: bankAccountId,
      bank_code: payload.meta.bankCode,
      file_name: fileName,
      status: "completed",
      row_count: payload.transactionCount,
      import_period: importPeriod,
      completed_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (impErr) throw impErr;

  const slugToId = await loadCategoryMap(supabase);

  const rows = payload.transactions.map((t) => ({
    user_id: userId,
    bank_account_id: bankAccountId,
    import_id: imp.id,
    category_id: slugToId.get(t.category) ?? null,
    transaction_date: t.date,
    description: t.description,
    amount: t.amount,
    type: t.type,
    balance: t.balance ?? null,
    category_source: "ai" as const,
    dedupe_hash: t.dedupeHash,
    payment_type: t.paymentType,
    payment_label: t.paymentLabel,
    simplified_description: t.simplifiedDescription,
    category_slug: t.category,
    is_trackable: t.isTrackable ?? (t.category !== "transfer" || t.type === "credit"),
  }));

  const chunk = 100;
  for (let i = 0; i < rows.length; i += chunk) {
    const { error } = await supabase.from("transactions").insert(rows.slice(i, i + chunk));
    if (error) throw error;
  }

  return imp.id;
}

async function loadCategoryMap(supabase: SupabaseClient) {
  const { data } = await supabase.from("categories").select("id, slug").is("user_id", null);
  const map = new Map<string, string>();
  for (const c of data ?? []) {
    map.set(c.slug, c.id);
  }
  return map;
}

export async function loadTransactionsForAccounts(
  supabase: SupabaseClient,
  userId: string,
  accountIds: string[],
): Promise<NormalizedTransaction[]> {
  if (accountIds.length === 0) return [];

  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .in("bank_account_id", accountIds)
    .order("transaction_date", { ascending: true });

  if (error) throw error;

  return (data ?? []).map(dbRowToNormalized);
}

function dbRowToNormalized(row: Record<string, unknown>): NormalizedTransaction {
  return {
    date: String(row.transaction_date).slice(0, 10),
    description: String(row.description),
    amount: Number(row.amount),
    type: row.type as "debit" | "credit",
    balance: row.balance != null ? Number(row.balance) : undefined,
    category: (row.category_slug as NormalizedTransaction["category"]) ?? "other",
    categoryLabel: String(row.payment_label ?? row.category_slug ?? "Other"),
    paymentType: (row.payment_type as NormalizedTransaction["paymentType"]) ?? "other",
    paymentLabel: String(row.payment_label ?? "Other"),
    simplifiedDescription: String(row.simplified_description ?? row.description),
    bankCode: "generic",
    dedupeHash: String(row.dedupe_hash),
  };
}
