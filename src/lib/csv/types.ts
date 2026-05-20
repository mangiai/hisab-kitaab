export type TransactionType = "debit" | "credit";

export type BankCode = "meezan" | "faysal" | "generic";

import type { PaymentType } from "./payment-type";

export type { PaymentType } from "./payment-type";
export { PAYMENT_TYPE_META } from "./payment-type";

export type CategorySlug =
  | "salary"
  | "remittance"
  | "other-income"
  | "food"
  | "fuel"
  | "bills"
  | "shopping"
  | "health"
  | "education"
  | "entertainment"
  | "subscriptions"
  | "investment"
  | "transfer"
  | "fees"
  | "other";

export type NormalizedTransaction = {
  date: string;
  valueDate?: string;
  docNo?: string;
  description: string;
  amount: number;
  type: TransactionType;
  balance?: number;
  category: CategorySlug;
  categoryLabel: string;
  paymentType: PaymentType;
  paymentLabel: string;
  simplifiedDescription: string;
  isTrackable?: boolean;
  bankCode: BankCode;
  dedupeHash: string;
};

export type StatementMeta = {
  accountNumber?: string;
  openingBalance?: number;
  closingBalance?: number;
  currency?: string;
  bankCode: BankCode;
  bankName: string;
};

export type ParseResult = {
  meta: StatementMeta;
  transactions: NormalizedTransaction[];
  warnings: string[];
};

export type MonthlySummary = {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number;
};

export type CategoryBreakdown = {
  slug: CategorySlug;
  label: string;
  amount: number;
  count: number;
};

export type DashboardSummary = {
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  savingsRate: number;
  transactionCount: number;
  monthly: MonthlySummary[];
  categories: CategoryBreakdown[];
  investmentCapacity: {
    low: number;
    high: number;
    safeAmount: number;
    disposable: number;
    explanation: string;
  };
};
