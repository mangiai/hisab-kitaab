import type { CategorySlug, TransactionType } from "./types";

const RULES: { slug: CategorySlug; label: string; patterns: RegExp[]; income?: boolean }[] = [
  {
    slug: "remittance",
    label: "Remittance",
    patterns: [/REMITTANCE FROM/i, /FUNDS RECEIVED FROM/i, /SALARY/i, /PAYROLL/i],
    income: true,
  },
  {
    slug: "other-income",
    label: "Other Income",
    patterns: [/MONEY RECEIVED FROM/i, /FUND TRANSFER.*FROM/i, /CREDIT/i],
    income: true,
  },
  {
    slug: "food",
    label: "Food & Groceries",
    patterns: [/FOOD PANDA/i, /BURGER/i, /BAKERY/i, /RESTAUR/i, /PIZZA/i, /MANDI HOUSE/i, /PHARMACY/i],
  },
  {
    slug: "fuel",
    label: "Fuel & Transport",
    patterns: [/PSO/i, /SHELL/i, /HASCOL/i, /FILLING STA/i, /SERVICE STATI/i, /ATTOCK/i],
  },
  {
    slug: "entertainment",
    label: "Entertainment",
    patterns: [/APPLE\.COM/i, /GOOGLE\*/i, /GAMING/i, /UPWORK/i, /THEATRE/i],
  },
  {
    slug: "shopping",
    label: "Shopping",
    patterns: [
      /POS TRANSACTION/i,
      /ONLINE PURCHASE/i,
      /DEBIT CARD PURCHASE/i,
      /COMPUTER WORLD/i,
      /IDEAS/i,
    ],
  },
  {
    slug: "transfer",
    label: "Transfer",
    patterns: [
      /RAAST P2P/i,
      /MONEY TRANSFERRED TO/i,
      /EASYPAISA/i,
      /JAZZ CASH/i,
      /NAYAPAY/i,
      /SADAPAY/i,
    ],
  },
  {
    slug: "fees",
    label: "Bank Fees",
    patterns: [/BANK CHARGES/i, /CHARGES TAXES/i, /FED STAN/i, /SMS ANNUAL/i],
  },
  {
    slug: "bills",
    label: "Bills & Utilities",
    patterns: [/ATM CASH WITHDRAWAL/i],
  },
];

export function categorize(
  description: string,
  type: TransactionType,
): { slug: CategorySlug; label: string } {
  for (const rule of RULES) {
    if (rule.income && type !== "credit") continue;
    if (!rule.income && type === "credit" && rule.slug !== "remittance" && rule.slug !== "other-income") {
      // credits can still match income rules above
    }
    if (rule.patterns.some((p) => p.test(description))) {
      return { slug: rule.slug, label: rule.label };
    }
  }

  if (type === "credit") {
    return { slug: "other-income", label: "Other Income" };
  }

  return { slug: "other", label: "Other" };
}
