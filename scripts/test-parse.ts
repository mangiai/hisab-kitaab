import { readFileSync } from "fs";
import { join } from "path";
import { parseFaysalWorkbook } from "../src/lib/csv/banks/faysal";
import { parseMeezanCsv } from "../src/lib/csv/banks/meezan";
import { buildDashboard } from "../src/lib/csv/aggregate";

const root = join(process.cwd(), "ignore/statements");

const meezanPath = join(root, "Meezan Templete 1-Jan to 20 May.csv");
const faysalPath = join(root, "Faysal Template 1-Jan to 20 May.xls");

console.log("=== Meezan ===");
const meezan = parseMeezanCsv(readFileSync(meezanPath, "utf-8"));
const meezanDash = buildDashboard(meezan.transactions);
console.log("transactions:", meezan.transactions.length);
console.log("income:", meezanDash.totalIncome, "expenses:", meezanDash.totalExpenses);
console.log("invest:", meezanDash.investmentCapacity.low, "-", meezanDash.investmentCapacity.high);

console.log("\n=== Faysal ===");
const faysalBuf = readFileSync(faysalPath).buffer;
const faysal = parseFaysalWorkbook(faysalBuf);
const faysalDash = buildDashboard(faysal.transactions);
console.log("transactions:", faysal.transactions.length);
console.log("warnings:", faysal.warnings);
console.log("income:", faysalDash.totalIncome, "expenses:", faysalDash.totalExpenses);
if (faysal.transactions[0]) {
  console.log("sample:", faysal.transactions[0]);
}
