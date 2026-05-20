"use client";

import { useEffect, useState } from "react";
import type { NormalizedTransaction } from "@/lib/csv/types";
import type { AiGoalsResult } from "@/lib/ai/goals";
import { enrichAll } from "@/lib/csv/enrich";

type Props = {
  transactions: NormalizedTransaction[];
  cached?: AiGoalsResult | null;
  onLoaded?: (goals: AiGoalsResult) => void;
};

export function AiGoalsPanel({ transactions, cached, onLoaded }: Props) {
  const [data, setData] = useState<AiGoalsResult | null>(cached ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cached) {
      setData(cached);
      return;
    }
    if (transactions.length === 0) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/ai/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactions: enrichAll(transactions) }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Failed");
        if (!cancelled) {
          setData(json as AiGoalsResult);
          onLoaded?.(json as AiGoalsResult);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "AI unavailable");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [transactions, cached, onLoaded]);

  return (
    <div className="glass border-[var(--gold)]/25">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold">🎯 AI — next goals (simplified)</h3>
        {data?.source && (
          <span className="pill bg-[var(--bg-elevated)] text-[10px] text-[var(--muted)]">
            {data.source === "openrouter" ? "OpenRouter" : "Smart rules"}
          </span>
        )}
      </div>

      {loading && (
        <p className="mt-4 animate-pulse text-sm text-[var(--muted)]">Thinking about your hisab…</p>
      )}
      {error && <p className="mt-4 text-sm text-[var(--danger)]">{error}</p>}

      {data && !loading && (
        <>
          <p className="mt-3 text-sm text-[var(--primary-glow)]">{data.summary}</p>
          <ul className="mt-4 space-y-3">
            {data.goals.map((g) => (
              <li
                key={g.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3"
              >
                <div className="flex items-start gap-2">
                  <span className="text-xl">{g.emoji}</span>
                  <div>
                    <p className="font-bold">
                      {g.title}
                      <span
                        className={`ml-2 text-[10px] uppercase ${
                          g.priority === "high"
                            ? "text-[var(--danger)]"
                            : g.priority === "medium"
                              ? "text-[var(--gold)]"
                              : "text-[var(--muted)]"
                        }`}
                      >
                        {g.priority}
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{g.action}</p>
                    <p className="mt-1 text-xs text-[var(--accent)]">{g.timeframe}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
