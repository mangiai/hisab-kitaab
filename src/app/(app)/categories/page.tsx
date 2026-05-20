"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  slug: string;
  name_en: string;
  icon: string | null;
  user_id: string | null;
};

const SYSTEM_ICONS: Record<string, string> = {
  salary: "💰",
  remittance: "✈️",
  food: "🍔",
  fuel: "⛽",
  bills: "💡",
  shopping: "🛍️",
  health: "🏥",
  education: "📚",
  entertainment: "🎬",
  subscriptions: "📱",
  transfer: "↔️",
  fees: "🏦",
  investment: "📈",
  charity: "🤲",
  "family-support": "🏠",
  "other-income": "💵",
  other: "📦",
};

export default function CategoriesPage() {
  const [system, setSystem] = useState<Category[]>([]);
  const [mine, setMine] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("categories")
      .select("id, slug, name_en, icon, user_id")
      .order("sort_order")
      .then(({ data }) => {
        const rows = (data ?? []) as Category[];
        setSystem(rows.filter((c) => !c.user_id));
        setMine(rows.filter((c) => c.user_id));
        setLoading(false);
      });
  }, []);

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organise how your transactions are grouped. System categories ship with the app; custom ones coming soon."
      >
        <button type="button" className="btn-primary text-sm" disabled title="Soon">
          + New category
        </button>
      </PageHeader>

      <section className="mb-8">
        <h2 className="mb-1 font-bold">System categories</h2>
        <p className="mb-4 text-sm text-[var(--muted)]">
          Built-in buckets. Customize color and icon — soon.
        </p>
        <div className="bento divide-y divide-[var(--border)] p-0 overflow-hidden">
          {loading && (
            <p className="p-6 text-center text-sm text-[var(--muted)] animate-pulse">Loading…</p>
          )}
          {!loading &&
            system.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{c.icon ?? SYSTEM_ICONS[c.slug] ?? "📦"}</span>
                  <span className="font-medium">{c.name_en}</span>
                  <span className="pill bg-[var(--primary)]/10 text-[10px] text-[var(--primary-glow)]">
                    System
                  </span>
                </div>
                <span className="text-xs text-[var(--muted)]">Edit soon</span>
              </div>
            ))}
          {!loading && system.length === 0 && (
            <p className="p-6 text-center text-sm text-[var(--muted)]">
              Run Supabase migrations to seed system categories.
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-1 font-bold">My categories</h2>
        <div className="bento border-dashed text-center py-10">
          {mine.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No custom categories yet. Create one to get started — coming in the next drop.
            </p>
          ) : (
            <ul className="text-left">
              {mine.map((c) => (
                <li key={c.id} className="py-2 font-medium">
                  {c.name_en}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
