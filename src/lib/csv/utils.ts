import { createHash } from "crypto";
import type { BankCode, NormalizedTransaction, TransactionType } from "./types";
import { categorize } from "./categorize";
import { classifyPayment } from "./payment-type";

export function parseDatePK(value: string): string | null {
  const trimmed = value.trim();
  const m = trimmed.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (!m) return null;
  const months: Record<string, string> = {
    Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
    Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
  };
  const mon = months[m[2]];
  if (!mon) return null;
  const day = m[1].padStart(2, "0");
  return `${m[3]}-${mon}-${day}`;
}

export function parseAmount(value: string | number | undefined): number {
  if (value === undefined || value === null) return 0;
  if (typeof value === "number") return Math.abs(value);
  const cleaned = String(value).replace(/,/g, "").replace(/PKR/gi, "").trim();
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? Math.abs(n) : 0;
}

export function buildTransaction(input: {
  date: string;
  valueDate?: string;
  docNo?: string;
  description: string;
  debit?: number;
  credit?: number;
  balance?: number;
  bankCode: BankCode;
}): NormalizedTransaction | null {
  const debit = input.debit ?? 0;
  const credit = input.credit ?? 0;
  if (debit <= 0 && credit <= 0) return null;

  const type: TransactionType = credit > 0 ? "credit" : "debit";
  const amount = credit > 0 ? credit : debit;
  const { slug, label } = categorize(input.description, type);
  const payment = classifyPayment(input.description, type);

  const dedupeHash = createHash("sha256")
    .update(`${input.bankCode}|${input.date}|${amount}|${type}|${input.description}`)
    .digest("hex")
    .slice(0, 32);

  return {
    date: input.date,
    valueDate: input.valueDate,
    docNo: input.docNo,
    description: input.description,
    amount,
    type,
    balance: input.balance,
    category: slug,
    categoryLabel: label,
    paymentType: payment.paymentType,
    paymentLabel: payment.paymentLabel,
    simplifiedDescription: payment.simplifiedDescription,
    bankCode: input.bankCode,
    dedupeHash,
  };
}

export function cellString(value: unknown): string {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}
