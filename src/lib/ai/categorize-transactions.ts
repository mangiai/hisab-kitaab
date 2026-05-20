import { AI_CATEGORIES } from "@/lib/constants";
import type { NormalizedTransaction } from "@/lib/csv/types";
import { categorize } from "@/lib/csv/categorize";
import type { CategorySlug } from "@/lib/csv/types";

export type AiCategorizedRow = {
  index: number;
  category: CategorySlug;
  categoryLabel: string;
  isTrackable: boolean;
  reason: string;
};

const LABELS: Record<string, string> = {
  salary: "Salary",
  remittance: "Remittance",
  food: "Food & Groceries",
  fuel: "Fuel & Transport",
  bills: "Bills & Utilities",
  shopping: "Shopping",
  health: "Health",
  education: "Education",
  entertainment: "Entertainment",
  subscriptions: "Subscriptions",
  transfer: "Transfer",
  fees: "Bank Fees",
  investment: "Investment",
  "other-income": "Other Income",
  other: "Other",
};

const BATCH_SIZE = 40;
const MAX_PARALLEL = 4;

/** Fast path: rules only. AI optional and only for hard rows. */
export async function aiCategorizeTransactions(
  transactions: NormalizedTransaction[],
  options?: { onlyUncategorized?: boolean; onProgress?: (done: number, total: number) => void },
): Promise<NormalizedTransaction[]> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key || transactions.length === 0) {
    return transactions;
  }

  const indices: number[] = [];
  for (let i = 0; i < transactions.length; i++) {
    if (options?.onlyUncategorized && transactions[i].category !== "other") continue;
    indices.push(i);
  }

  if (indices.length === 0) {
    return transactions;
  }

  const updated = [...transactions];
  const batches: { offset: number; items: NormalizedTransaction[]; globalIndices: number[] }[] = [];

  for (let b = 0; b < indices.length; b += BATCH_SIZE) {
    const sliceIndices = indices.slice(b, b + BATCH_SIZE);
    batches.push({
      offset: sliceIndices[0],
      items: sliceIndices.map((i) => transactions[i]),
      globalIndices: sliceIndices,
    });
  }

  let completed = 0;
  const total = batches.length;

  for (let i = 0; i < batches.length; i += MAX_PARALLEL) {
    const chunk = batches.slice(i, i + MAX_PARALLEL);
    const results = await Promise.all(
      chunk.map((batch) => categorizeBatch(key, batch.items, batch.globalIndices)),
    );

    for (const batchResults of results) {
      for (const r of batchResults) {
        if (updated[r.index]) {
          updated[r.index] = {
            ...updated[r.index],
            category: r.category,
            categoryLabel: r.categoryLabel,
            isTrackable: r.isTrackable,
          };
        }
      }
      completed += 1;
      options?.onProgress?.(completed, total);
    }
  }

  return updated;
}

async function categorizeBatch(
  apiKey: string,
  batch: NormalizedTransaction[],
  globalIndices: number[],
): Promise<AiCategorizedRow[]> {
  const model = process.env.OPENROUTER_MODEL ?? "openrouter/auto";
  const payload = batch.map((t, i) => ({
    i: globalIndices[i],
    description: t.simplifiedDescription || t.description,
    type: t.type,
    paymentType: t.paymentType,
    amount: t.amount,
  }));

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
        "X-Title": "Hisab Kitaab",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: `Categorize Pakistani bank transactions. Categories: ${AI_CATEGORIES.join(", ")}.
Return JSON: {"items":[{"i":0,"category":"food","isTrackable":true}]}`,
          },
          { role: "user", content: JSON.stringify(payload) },
        ],
        response_format: { type: "json_object" },
        max_tokens: 2000,
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!res.ok) return fallbackBatch(batch, globalIndices);

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) return fallbackBatch(batch, globalIndices);

    const parsed = JSON.parse(text) as {
      items?: { i: number; category: string; isTrackable?: boolean; reason?: string }[];
    };

    return (parsed.items ?? []).map((item) => {
      const slug = normalizeSlug(item.category);
      return {
        index: item.i,
        category: slug,
        categoryLabel: LABELS[slug] ?? "Other",
        isTrackable: item.isTrackable !== false,
        reason: item.reason ?? "",
      };
    });
  } catch {
    return fallbackBatch(batch, globalIndices);
  }
}

function fallbackBatch(
  batch: NormalizedTransaction[],
  globalIndices: number[],
): AiCategorizedRow[] {
  return batch.map((t, j) => {
    const { slug, label } = categorize(t.description, t.type);
    return {
      index: globalIndices[j],
      category: slug,
      categoryLabel: label,
      isTrackable: slug !== "transfer" || t.type === "credit",
      reason: "rules",
    };
  });
}

function normalizeSlug(raw: string): CategorySlug {
  const s = raw.toLowerCase().replace(/\s+/g, "-") as CategorySlug;
  if (AI_CATEGORIES.includes(s as (typeof AI_CATEGORIES)[number])) {
    return s;
  }
  if (raw.toLowerCase().includes("grocer")) return "food";
  if (raw.toLowerCase().includes("transport")) return "fuel";
  return "other";
}
