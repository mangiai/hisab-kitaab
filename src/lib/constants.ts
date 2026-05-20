export type ImportPeriod = "last_month" | "last_6_months" | "last_year" | "all_available";

export const IMPORT_PERIODS: {
  value: ImportPeriod;
  label: string;
  hint: string;
}[] = [
  {
    value: "last_month",
    label: "Last month",
    hint: "Only transactions from the previous calendar month",
  },
  {
    value: "last_6_months",
    label: "Last 6 months",
    hint: "Rolling 6 months from your latest statement date",
  },
  {
    value: "last_year",
    label: "Last 12 months",
    hint: "Annual view — full year of data in the file",
  },
  {
    value: "all_available",
    label: "Everything in file",
    hint: "Use all rows in the uploaded statement",
  },
];

export const AI_CATEGORIES = [
  "salary",
  "remittance",
  "food",
  "fuel",
  "bills",
  "shopping",
  "health",
  "education",
  "entertainment",
  "subscriptions",
  "transfer",
  "fees",
  "investment",
  "other-income",
  "other",
] as const;
