import type { BankCode, ParseResult } from "../types";
import { parseFaysalWorkbook } from "./faysal";
import { parseMeezanCsv } from "./meezan";

export function detectBank(fileName: string, mimeType?: string): BankCode {
  const lower = fileName.toLowerCase();
  if (lower.includes("meezan") || lower.includes("amezn")) return "meezan";
  if (lower.includes("faysal") || lower.includes("fays")) return "faysal";
  if (mimeType?.includes("spreadsheet") || lower.endsWith(".xls") || lower.endsWith(".xlsx")) {
    return "faysal";
  }
  return "generic";
}

export async function parseStatementFile(
  file: File,
  bankOverride?: BankCode,
): Promise<ParseResult> {
  const bank = bankOverride ?? detectBank(file.name, file.type);
  const buffer = await file.arrayBuffer();

  if (bank === "meezan" || (file.name.toLowerCase().endsWith(".csv") && bank !== "faysal")) {
    const text = new TextDecoder("utf-8").decode(buffer);
    return parseMeezanCsv(text);
  }

  if (
    bank === "faysal" ||
    file.name.toLowerCase().endsWith(".xls") ||
    file.name.toLowerCase().endsWith(".xlsx")
  ) {
    return parseFaysalWorkbook(buffer);
  }

  const text = new TextDecoder("utf-8").decode(buffer);
  return parseMeezanCsv(text);
}
