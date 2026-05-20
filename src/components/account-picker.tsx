"use client";

import { useEffect, useState } from "react";
import type { SavedAccount } from "@/lib/storage/types";
import { getAccounts, getActiveAccountId, setActiveAccountId } from "@/lib/storage/store";
import Link from "next/link";

type Props = {
  value: string | null;
  onChange: (id: string | null) => void;
};

export function AccountPicker({ value, onChange }: Props) {
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);

  useEffect(() => {
    setAccounts(getAccounts());
    const active = getActiveAccountId();
    if (active && !value) onChange(active);
  }, [value, onChange]);

  if (accounts.length === 0) {
    return (
      <div className="glass text-sm">
        <p className="text-[var(--muted)]">No accounts yet.</p>
        <Link href="/accounts" className="btn-primary mt-3 inline-block text-sm">
          + Add Meezan / Faysal account
        </Link>
      </div>
    );
  }

  return (
    <div>
      <label className="mb-1 block text-sm font-semibold">Save to account</label>
      <select
        value={value ?? ""}
        onChange={(e) => {
          const id = e.target.value || null;
          onChange(id);
          setActiveAccountId(id);
        }}
        className="input-field"
      >
        <option value="">Select account…</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} ({a.bankLabel})
          </option>
        ))}
      </select>
    </div>
  );
}
