import type { DashboardSummary, NormalizedTransaction, StatementMeta } from "./csv/types";
import type { InsightsSummary } from "./csv/insights";
import type { LiveSpendingSnapshot } from "./csv/spending-live";
import type { AiGoalsResult } from "./ai/goals";

export type ParseApiResponse = {
  meta: StatementMeta;
  warnings: string[];
  transactionCount: number;
  transactions: NormalizedTransaction[];
  dashboard: DashboardSummary;
  insights: InsightsSummary;
  liveSpending: LiveSpendingSnapshot;
  importPeriod?: import("@/lib/constants").ImportPeriod;
  aiGoals?: AiGoalsResult;
};
