"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/client";
import { BANK_OPTIONS } from "@/lib/storage/types";
import type { BankCode } from "@/lib/csv/types";

type Acc = {
  id: string;
  name: string;
  bank_code: string;
  is_default: boolean;
  transactionCount: number;
  importCount: number;
  lastImportAt: string | null;
};

export default function AccountsPage() {
  const pathname = usePathname();
  const [accounts, setAccounts] = useState<Acc[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newBank, setNewBank] = useState<BankCode>("faysal");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: accountRows } = await supabase
      .from("bank_accounts")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false });

    const { data: txRows } = await supabase
      .from("transactions")
      .select("bank_account_id")
      .eq("user_id", user.id);

    const txCountByAccount = new Map<string, number>();
    for (const row of txRows ?? []) {
      const id = row.bank_account_id as string | null;
      if (!id) continue;
      txCountByAccount.set(id, (txCountByAccount.get(id) ?? 0) + 1);
    }

    const { data: importRows } = await supabase
      .from("imports")
      .select("bank_account_id, completed_at, row_count")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: false });

    const importCountByAccount = new Map<string, number>();
    const lastImportByAccount = new Map<string, string>();
    for (const row of importRows ?? []) {
      const id = row.bank_account_id as string | null;
      if (!id) continue;
      importCountByAccount.set(id, (importCountByAccount.get(id) ?? 0) + 1);
      if (!lastImportByAccount.has(id) && row.completed_at) {
        lastImportByAccount.set(id, row.completed_at);
      }
    }

    const enriched: Acc[] = (accountRows ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      bank_code: a.bank_code,
      is_default: a.is_default,
      transactionCount: txCountByAccount.get(a.id) ?? 0,
      importCount: importCountByAccount.get(a.id) ?? 0,
      lastImportAt: lastImportByAccount.get(a.id) ?? null,
    }));

    setAccounts(enriched);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  async function addAccount(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !newName.trim()) return;
    await supabase.from("bank_accounts").insert({
      user_id: user.id,
      name: newName.trim(),
      bank_code: newBank,
      is_default: accounts.length === 0,
    });
    setNewName("");
    setShowAdd(false);
    refresh();
  }

  function formatCount(n: number) {
    return n.toLocaleString("en-PK");
  }

  function formatLastImport(iso: string | null) {
    if (!iso) return null;
    return new Date(iso).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <>
      <PageHeader title="Accounts" description="Manage your banks, wallets, and cash.">
        <button type="button" className="btn-primary text-sm" onClick={() => setShowAdd(true)}>
          + Add account
        </button>
      </PageHeader>

      {loading && accounts.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Loading accounts…</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-3xl">
          {accounts.map((a) => {
            const bank = BANK_OPTIONS.find((b) => b.code === a.bank_code);
            return (
              <div key={a.id} className="bento bento-glow">
                <div className="flex items-start justify-between">
                  <span className="text-2xl">🏦</span>
                  {a.is_default && (
                    <span className="pill bg-[var(--primary)]/15 text-[10px] text-[var(--primary-glow)]">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-3 font-bold">{a.name}</p>
                <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  {bank?.label ?? a.bank_code}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-3">
                  <div>
                    <p className="text-xs text-[var(--muted)]">Transactions</p>
                    <p className="text-xl font-extrabold text-[var(--primary-glow)]">
                      {a.transactionCount > 0 ? formatCount(a.transactionCount) : "0"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--muted)]">Imports</p>
                    <p className="text-xl font-extrabold">{formatCount(a.importCount)}</p>
                  </div>
                </div>
                {a.lastImportAt && (
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Last upload: {formatLastImport(a.lastImportAt)}
                  </p>
                )}
                <Link
                  href={`/upload?account=${a.id}`}
                  className="btn-ghost mt-4 inline-block text-sm"
                >
                  Upload statement →
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {accounts.length === 0 && !showAdd && !loading && (
        <div className="bento mt-6 max-w-lg text-center">
          <p className="text-[var(--muted)]">No accounts yet. Add your first bank.</p>
          <button type="button" className="btn-primary mt-4" onClick={() => setShowAdd(true)}>
            + Add account
          </button>
        </div>
      )}

      {showAdd && (
        <form onSubmit={addAccount} className="bento mt-6 max-w-lg space-y-3">
          <input
            className="input-field"
            placeholder="e.g. Meezan Savings"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <select
            className="input-field"
            value={newBank}
            onChange={(e) => setNewBank(e.target.value as BankCode)}
          >
            {BANK_OPTIONS.filter((b) => b.code !== "generic").map((b) => (
              <option key={b.code} value={b.code}>
                {b.label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1">
              Add
            </button>
            <button type="button" className="btn-ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </>
  );
}
