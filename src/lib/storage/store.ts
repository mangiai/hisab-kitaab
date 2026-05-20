"use client";

import type { ParseApiResponse } from "@/lib/api-types";
import { buildDashboard } from "@/lib/csv/aggregate";
import { enrichAll } from "@/lib/csv/enrich";
import { buildInsights } from "@/lib/csv/insights";
import { buildLiveSpending } from "@/lib/csv/spending-live";
import type { SavedAccount, SavedImport, UserProfile } from "./types";
import { BANK_OPTIONS } from "./types";

const KEYS = {
  profile: "hisab-profile",
  accounts: "hisab-accounts",
  imports: "hisab-imports",
  activeAccount: "hisab-active-account",
} as const;

function uid() {
  return crypto.randomUUID();
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getProfile(): UserProfile {
  return read<UserProfile>(KEYS.profile, {
    name: "Guest",
    currency: "PKR",
    createdAt: new Date().toISOString(),
  });
}

export function saveProfile(profile: Partial<UserProfile>) {
  write(KEYS.profile, { ...getProfile(), ...profile });
}

export function getAccounts(): SavedAccount[] {
  return read<SavedAccount[]>(KEYS.accounts, []);
}

export function getAccount(id: string): SavedAccount | undefined {
  return getAccounts().find((a) => a.id === id);
}

export function createAccount(input: {
  name: string;
  bankCode: SavedAccount["bankCode"];
  accountNumber?: string;
}): SavedAccount {
  const bank = BANK_OPTIONS.find((b) => b.code === input.bankCode) ?? BANK_OPTIONS[2];
  const account: SavedAccount = {
    id: uid(),
    name: input.name,
    bankCode: input.bankCode,
    bankLabel: bank.label,
    accountNumber: input.accountNumber,
    color: bank.color,
    createdAt: new Date().toISOString(),
  };
  const accounts = [...getAccounts(), account];
  write(KEYS.accounts, accounts);
  return account;
}

export function deleteAccount(accountId: string) {
  write(
    KEYS.accounts,
    getAccounts().filter((a) => a.id !== accountId),
  );
  const all = getAllImports();
  delete all[accountId];
  write(KEYS.imports, all);
}

export function getAllImports(): Record<string, SavedImport[]> {
  return read<Record<string, SavedImport[]>>(KEYS.imports, {});
}

export function getImportsForAccount(accountId: string): SavedImport[] {
  return getAllImports()[accountId] ?? [];
}

export function getLatestImport(accountId?: string): SavedImport | null {
  const ids = accountId ? [accountId] : getAccounts().map((a) => a.id);
  let latest: SavedImport | null = null;
  for (const id of ids) {
    for (const imp of getImportsForAccount(id)) {
      if (!latest || imp.importedAt > latest.importedAt) latest = imp;
    }
  }
  return latest;
}

export function saveImport(
  accountId: string,
  fileName: string,
  payload: ParseApiResponse,
): SavedImport {
  const record: SavedImport = {
    id: uid(),
    accountId,
    fileName,
    importedAt: new Date().toISOString(),
    meta: payload.meta,
    transactionCount: payload.transactionCount,
    warnings: payload.warnings,
    dashboard: payload.dashboard,
    insights: payload.insights,
    liveSpending: payload.liveSpending,
    aiGoals: payload.aiGoals,
    transactions: payload.transactions,
  };

  const all = getAllImports();
  const list = all[accountId] ?? [];
  const deduped = list.filter(
    (i) => i.fileName !== fileName || i.importedAt !== record.importedAt,
  );
  all[accountId] = [record, ...deduped].slice(0, 20);
  write(KEYS.imports, all);
  return record;
}

export function getActiveAccountId(): string | null {
  return read<string | null>(KEYS.activeAccount, null);
}

export function setActiveAccountId(id: string | null) {
  if (id) write(KEYS.activeAccount, id);
  else localStorage.removeItem(KEYS.activeAccount);
}

export type MergedAccountChip = {
  accountId: string;
  name: string;
  bankLabel: string;
  color: string;
  transactionCount: number;
};

export type MergedDashboard = {
  dashboard: ReturnType<typeof buildDashboard>;
  insights: ReturnType<typeof buildInsights>;
  liveSpending: ReturnType<typeof buildLiveSpending>;
  aiGoals?: SavedImport["aiGoals"];
  meta?: SavedImport["meta"];
  transactions: ReturnType<typeof enrichAll>;
  transactionCount: number;
  accountsIncluded: MergedAccountChip[];
};

/** Collect & dedupe transactions from all imports for given accounts */
export function collectTransactionsForAccounts(accountIds: string[]) {
  const seen = new Set<string>();
  const transactions: ReturnType<typeof enrichAll> = [];
  const counts = new Map<string, number>();

  for (const accountId of accountIds) {
    let n = 0;
    for (const imp of getImportsForAccount(accountId)) {
      for (const tx of enrichAll(imp.transactions)) {
        const key = `${accountId}|${tx.dedupeHash}`;
        if (seen.has(key)) continue;
        seen.add(key);
        transactions.push(tx);
        n += 1;
      }
    }
    counts.set(accountId, n);
  }

  transactions.sort((a, b) => a.date.localeCompare(b.date));
  return { transactions, counts };
}

export function mergeForDashboard(
  filter: "all" | string,
  accounts: SavedAccount[],
): MergedDashboard | null {
  const accountIds =
    filter === "all" ? accounts.map((a) => a.id) : accounts.some((a) => a.id === filter) ? [filter] : [];

  if (accountIds.length === 0) return null;

  const { transactions, counts } = collectTransactionsForAccounts(accountIds);
  if (transactions.length === 0) return null;

  const dashboard = buildDashboard(transactions);
  const insights = buildInsights(transactions, dashboard);
  const liveSpending = buildLiveSpending(transactions);

  const accountsIncluded: MergedAccountChip[] = accountIds
    .map((id) => {
      const acc = getAccount(id);
      if (!acc) return null;
      return {
        accountId: id,
        name: acc.name,
        bankLabel: acc.bankLabel,
        color: acc.color,
        transactionCount: counts.get(id) ?? 0,
      };
    })
    .filter((x): x is MergedAccountChip => x !== null);

  const latestMeta =
    filter !== "all"
      ? getImportsForAccount(filter)[0]?.meta
      : undefined;

  return {
    dashboard,
    insights,
    liveSpending,
    aiGoals: undefined,
    meta: latestMeta,
    transactions,
    transactionCount: transactions.length,
    accountsIncluded,
  };
}

/** @deprecated use mergeForDashboard */
export function mergeDashboardImports(imports: SavedImport[]): MergedDashboard | null {
  if (imports.length === 0) return null;
  const accountIds = [...new Set(imports.map((i) => i.accountId))];
  return mergeForDashboard(accountIds.length === 1 ? accountIds[0] : "all", getAccounts());
}
