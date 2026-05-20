import type { BankCode } from "@/lib/csv/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export type DbAccount = {
  id: string;
  name: string;
  bank_code: string;
  bank_label?: string;
  is_default: boolean;
  account_last_four: string | null;
};

const BANK_LABELS: Record<string, string> = {
  meezan: "Meezan Bank",
  faysal: "Faysal Bank",
  generic: "Other Bank",
};

export async function getAccounts(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("bank_accounts")
    .select("*")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    bank_code: row.bank_code as BankCode,
    bankLabel: BANK_LABELS[row.bank_code] ?? row.bank_code,
    is_default: row.is_default,
    color: row.bank_code === "meezan" ? "#10b981" : row.bank_code === "faysal" ? "#22d3ee" : "#a78bfa",
    accountNumber: row.account_last_four ?? undefined,
  }));
}

export async function getDefaultAccount(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("bank_accounts")
    .select("*")
    .eq("user_id", userId)
    .eq("is_default", true)
    .maybeSingle();
  return data;
}

export async function ensureDefaultAccount(
  supabase: SupabaseClient,
  userId: string,
  opts?: { name?: string; bankCode?: BankCode },
) {
  const existing = await getDefaultAccount(supabase, userId);
  if (existing) return existing;

  const { data, error } = await supabase
    .from("bank_accounts")
    .insert({
      user_id: userId,
      name: opts?.name ?? "My Kitaab",
      bank_code: opts?.bankCode ?? "generic",
      is_default: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createExtraAccount(
  supabase: SupabaseClient,
  userId: string,
  input: { name: string; bankCode: BankCode },
) {
  const { data, error } = await supabase
    .from("bank_accounts")
    .insert({
      user_id: userId,
      name: input.name,
      bank_code: input.bankCode,
      is_default: false,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
