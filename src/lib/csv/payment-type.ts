import type { TransactionType } from "./types";

/** How money moved — separate from spend category (food, fuel, etc.) */
export type PaymentType =
  | "inward"
  | "transfer_in"
  | "fund_transfer"
  | "pos"
  | "card"
  | "atm"
  | "wallet"
  | "fee"
  | "other";

export const PAYMENT_TYPE_META: Record<
  PaymentType,
  { label: string; emoji: string; direction: "in" | "out" | "both" }
> = {
  inward: { label: "Inward (Income)", emoji: "📥", direction: "in" },
  transfer_in: { label: "Transfer In", emoji: "↩️", direction: "in" },
  fund_transfer: { label: "Fund Transfer Out", emoji: "📤", direction: "out" },
  pos: { label: "POS", emoji: "🏪", direction: "out" },
  card: { label: "Card / Online", emoji: "💳", direction: "out" },
  atm: { label: "ATM Cash", emoji: "🏧", direction: "out" },
  wallet: { label: "Wallet (Jazz/Easy)", emoji: "📱", direction: "out" },
  fee: { label: "Bank Fees", emoji: "🏦", direction: "out" },
  other: { label: "Other", emoji: "📋", direction: "both" },
};

export function classifyPayment(
  description: string,
  type: TransactionType,
): { paymentType: PaymentType; paymentLabel: string; simplifiedDescription: string } {
  const d = description.trim();
  const upper = d.toUpperCase();

  if (type === "credit") {
    if (/REMITTANCE FROM|SALARY|PAYROLL|FUNDS RECEIVED FROM/i.test(upper)) {
      return pack("inward", d);
    }
    if (
      /RAAST.*FROM|FUND TRANSFER.*FROM|MONEY RECEIVED FROM|TRANSFER.*FROM|CREDIT/i.test(upper)
    ) {
      return pack("transfer_in", d);
    }
    return pack("inward", d);
  }

  // debits
  if (/BANK CHARGES|CHARGES TAXES|FED STAN|SMS ANNUAL/i.test(upper)) {
    return pack("fee", d);
  }
  if (/ATM CASH WITHDRAWAL/i.test(upper)) {
    return pack("atm", d);
  }
  if (/EASYPAISA|JAZZ CASH|JAZZCASH|NAYAPAY|SADAPAY|UPAISA/i.test(upper) && /TRANSFER/i.test(upper)) {
    return pack("wallet", d);
  }
  if (
    /RAAST P2P FUND TRANSFER TO|RAAST FUND TRANSFERRED TO|MONEY TRANSFERRED TO|FUNDS TRANSFERRED TO|FUND TRANSFER TO/i.test(
      upper,
    )
  ) {
    return pack("fund_transfer", d);
  }
  if (/POS TRANSACTION|\(IPS\) POS/i.test(upper)) {
    return pack("pos", d);
  }
  if (/DEBIT CARD PURCHASE|ONLINE PURCHASE/i.test(upper)) {
    return pack("card", d);
  }
  if (/MONEY TRANSFERRED TO/i.test(upper)) {
    return pack("fund_transfer", d);
  }

  return pack("other", d);
}

function pack(
  paymentType: PaymentType,
  raw: string,
): { paymentType: PaymentType; paymentLabel: string; simplifiedDescription: string } {
  return {
    paymentType,
    paymentLabel: PAYMENT_TYPE_META[paymentType].label,
    simplifiedDescription: simplifyDescription(raw, paymentType),
  };
}

function simplifyDescription(raw: string, paymentType: PaymentType): string {
  const cleaned = raw
    .replace(/STAN\s*\(\d+\)/gi, "")
    .replace(/REF\s*#?\s*\d+/gi, "")
    .replace(/AMEZNPKKA\d+/gi, "")
    .replace(/FAYS\d+/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (paymentType === "pos") {
    const m = cleaned.match(/(.+?)\s+POS Transaction/i);
    if (m) return m[1].trim().slice(0, 48);
  }
  if (paymentType === "card") {
    const m = cleaned.match(/Online Purchase\s+(.+)/i) || cleaned.match(/DEBIT CARD PURCHASE AT\s+(.+)/i);
    if (m) return m[1].trim().slice(0, 48);
  }
  if (paymentType === "fund_transfer" || paymentType === "transfer_in") {
    const m = cleaned.match(/transfer(?:red)?\s+to\s+([^A]+)/i) || cleaned.match(/from\s+([^R]+)/i);
    if (m) return m[1].trim().slice(0, 40);
  }

  return cleaned.slice(0, 56) || raw.slice(0, 56);
}
