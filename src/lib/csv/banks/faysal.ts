import * as XLSX from "xlsx";
import type { ParseResult } from "../types";
import { buildTransaction, cellString, parseAmount } from "../utils";

type SheetRow = (string | number | undefined)[];

/** Faysal Bank .xls layout (verified):
 * Row 13: Date | Transaction ID | Description | Withdrawals | Deposits | Balance
 * Data from row 14+, amounts in cols 10/11/12 (0-indexed)
 */
const COL = {
  date: 1,
  txnId: 2,
  description: 5,
  withdrawals: 10,
  deposits: 11,
  balance: 12,
};

export function parseFaysalWorkbook(buffer: ArrayBuffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const raw: SheetRow[] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  const warnings: string[] = [];
  let openingBalance: number | undefined;
  let closingBalance: number | undefined;
  let accountNumber: string | undefined;

  for (const row of raw.slice(0, 15)) {
    const label = cellString(row[1]).toLowerCase();
    if (label.includes("opening balance as on")) {
      openingBalance = parseAmount(row[COL.balance]);
    }
    if (label.includes("closing balance as on")) {
      closingBalance = parseAmount(row[COL.balance]);
    }
    if (cellString(row[8]).toLowerCase().includes("account number")) {
      accountNumber = cellString(row[9]) || accountNumber;
    }
  }

  const headerIdx = raw.findIndex((row) => {
    const d = cellString(row[COL.date]).toLowerCase();
    const w = cellString(row[COL.withdrawals]).toLowerCase();
    return d === "date" && (w === "withdrawals" || w.includes("withdrawal"));
  });

  if (headerIdx === -1) {
    throw new Error("Faysal statement: could not find transaction header row");
  }

  const transactions = [];
  for (let i = headerIdx + 1; i < raw.length; i++) {
    const row = raw[i];
    const dateRaw = cellString(row[COL.date]);
    if (!dateRaw || dateRaw.toLowerCase() === "date") continue;

    const iso = parseFaysalDate(dateRaw, row[COL.date]);
    if (!iso) {
      warnings.push(`Skipped row ${i + 1}: invalid date "${dateRaw}"`);
      continue;
    }

    const description = cellString(row[COL.description]);
    if (!description) continue;

    const debit = parseAmount(row[COL.withdrawals]);
    const credit = parseAmount(row[COL.deposits]);
    const balance = parseAmount(row[COL.balance]);

    const tx = buildTransaction({
      date: iso,
      docNo: cellString(row[COL.txnId]) || undefined,
      description,
      debit,
      credit,
      balance: balance > 0 ? balance : undefined,
      bankCode: "faysal",
    });

    if (tx) transactions.push(tx);
  }

  return {
    meta: {
      accountNumber,
      openingBalance,
      closingBalance,
      currency: "PKR",
      bankCode: "faysal",
      bankName: "Faysal Bank",
    },
    transactions,
    warnings,
  };
}

/** Parses "Jan 01, 2026" or "Jan 01,2026" */
export function parseFaysalDate(text: string, raw?: unknown): string | null {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }

  const m = text.trim().match(/^([A-Za-z]{3})\s+(\d{1,2}),?\s*(\d{4})$/);
  if (!m) return null;

  const months: Record<string, string> = {
    Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
    Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
  };
  const mon = months[m[1]];
  if (!mon) return null;
  return `${m[3]}-${mon}-${m[2].padStart(2, "0")}`;
}
