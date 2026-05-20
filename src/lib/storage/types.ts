import type { BankCode, NormalizedTransaction, StatementMeta } from "@/lib/csv/types";
import type { DashboardSummary } from "@/lib/csv/types";
import type { InsightsSummary } from "@/lib/csv/insights";
import type { LiveSpendingSnapshot } from "@/lib/csv/spending-live";
import type { AiGoalsResult } from "@/lib/ai/goals";

export type UserProfile = {
  name: string;
  currency: "PKR";
  createdAt: string;
};

export type SavedAccount = {
  id: string;
  name: string;
  bankCode: BankCode;
  bankLabel: string;
  accountNumber?: string;
  color: string;
  createdAt: string;
};

export type SavedImport = {
  id: string;
  accountId: string;
  fileName: string;
  importedAt: string;
  meta: StatementMeta;
  transactionCount: number;
  warnings: string[];
  dashboard: DashboardSummary;
  insights: InsightsSummary;
  liveSpending: LiveSpendingSnapshot;
  aiGoals?: AiGoalsResult;
  transactions: NormalizedTransaction[];
};

export const BANK_OPTIONS: { code: BankCode; label: string; color: string }[] = [
  { code: "meezan", label: "Meezan Bank", color: "#10b981" },
  { code: "faysal", label: "Faysal Bank", color: "#22d3ee" },
  { code: "generic", label: "Other Bank", color: "#a78bfa" },
];
