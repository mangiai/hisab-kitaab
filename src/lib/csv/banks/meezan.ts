import type { ParseResult } from "../types";
import { buildTransaction, cellString, parseAmount, parseDatePK } from "../utils";

/**
 * Meezan Bank CSV export format (verified):
 * Row 0: account number
 * Row 1: Opening Balance,PKR ...
 * Row 2: Closing Balance,PKR ...
 * Row 3: Currency,...
 * Row 4: Booking Date,Value Date,Doc No,Description,Debit,Credit,Available Balance
 * Row 5+: transactions
 */
export function parseMeezanCsv(text: string): ParseResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const warnings: string[] = [];
  const rows = lines.map((line) => splitCsvLine(line));

  let accountNumber: string | undefined;
  let openingBalance: number | undefined;
  let closingBalance: number | undefined;
  let currency = "PKR";

  if (rows[0]?.[0] && /^\d+$/.test(rows[0][0])) {
    accountNumber = rows[0][0];
  }

  for (const row of rows.slice(0, 5)) {
    const label = cellString(row[0]).toLowerCase();
    if (label.startsWith("opening balance")) {
      openingBalance = parseAmount(row[1]);
    }
    if (label.startsWith("closing balance")) {
      closingBalance = parseAmount(row[1]);
    }
    if (label.startsWith("currency")) {
      currency = cellString(row[1]) || "PKR";
    }
  }

  const headerIdx = rows.findIndex((r) =>
    cellString(r[0]).toLowerCase().includes("booking date"),
  );
  if (headerIdx === -1) {
    throw new Error("Meezan CSV: could not find transaction header row");
  }

  const transactions = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 5) continue;

    const bookingDate = parseDatePK(cellString(row[0]));
    if (!bookingDate) {
      warnings.push(`Skipped row ${i + 1}: invalid date`);
      continue;
    }

    const tx = buildTransaction({
      date: bookingDate,
      valueDate: parseDatePK(cellString(row[1])) ?? undefined,
      docNo: cellString(row[2]) || undefined,
      description: cellString(row[3]),
      debit: parseAmount(row[4]),
      credit: parseAmount(row[5]),
      balance: parseAmount(row[6]),
      bankCode: "meezan",
    });

    if (tx) transactions.push(tx);
  }

  return {
    meta: {
      accountNumber,
      openingBalance,
      closingBalance,
      currency,
      bankCode: "meezan",
      bankName: "Meezan Bank",
    },
    transactions,
    warnings,
  };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === "," && !inQuotes) {
      result.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  result.push(current);
  return result;
}
