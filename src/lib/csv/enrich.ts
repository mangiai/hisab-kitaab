import type { NormalizedTransaction } from "./types";
import { classifyPayment } from "./payment-type";

/** Backfill payment fields for imports saved before payment-type existed */
export function enrichTransaction(tx: NormalizedTransaction): NormalizedTransaction {
  if (tx.paymentType && tx.paymentLabel) return tx;
  const p = classifyPayment(tx.description, tx.type);
  return {
    ...tx,
    paymentType: tx.paymentType ?? p.paymentType,
    paymentLabel: tx.paymentLabel ?? p.paymentLabel,
    simplifiedDescription: tx.simplifiedDescription ?? p.simplifiedDescription,
  };
}

export function enrichAll(transactions: NormalizedTransaction[]) {
  return transactions.map(enrichTransaction);
}
