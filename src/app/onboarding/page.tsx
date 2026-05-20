"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BANK_OPTIONS } from "@/lib/storage/types";
import type { BankCode } from "@/lib/csv/types";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [bank, setBank] = useState<BankCode>("meezan");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.replace("/auth/login");
    });
  }, [router]);

  async function finish() {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error: profileErr } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        display_name: name || "Guest",
        onboarding_completed: true,
      },
      { onConflict: "id" },
    );

    if (profileErr) {
      const hint =
        profileErr.message.includes("profiles") || profileErr.code === "PGRST205"
          ? " Database not set up — open Supabase → SQL Editor and run supabase/APPLY_IN_DASHBOARD.sql"
          : "";
      setError(profileErr.message + hint);
      setLoading(false);
      return;
    }

    const bankLabel = BANK_OPTIONS.find((b) => b.code === bank)?.label ?? "Bank";
    const { error: accErr } = await supabase.from("bank_accounts").insert({
      user_id: user.id,
      name: `${bankLabel} — Main`,
      bank_code: bank,
      is_default: true,
    });

    if (accErr) {
      setError(accErr.message);
      setLoading(false);
      return;
    }

    router.push("/upload");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10 sm:py-16">
      <div className="glass glass-glow">
        <p className="pill bg-[var(--primary)]/15 text-[var(--primary-glow)]">Welcome</p>
        <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">Set up your kitaab</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          One default account to start. Add more banks later only if you need them.
        </p>

        <div className="mt-6 flex gap-2">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full ${step >= s ? "bg-[var(--primary)]" : "bg-[var(--border)]"}`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="mt-8 space-y-4">
            <label className="block text-sm font-semibold">Your name</label>
            <input
              className="input-field"
              placeholder="Hassan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => name.trim() && setStep(2)}
              disabled={!name.trim()}
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="mt-8 space-y-4">
            <label className="block text-sm font-semibold">Primary bank</label>
            <div className="grid gap-2 sm:grid-cols-3">
              {BANK_OPTIONS.filter((b) => b.code !== "generic").map((b) => (
                <button
                  key={b.code}
                  type="button"
                  onClick={() => setBank(b.code)}
                  className={`rounded-xl border p-3 text-left text-sm font-semibold transition ${
                    bank === b.code
                      ? "border-[var(--primary)] bg-[var(--primary)]/15"
                      : "border-[var(--border)]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--muted)]">
              This becomes your default account. Meezan CSV & Faysal XLS supported.
            </p>
            {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
            <button type="button" className="btn-primary w-full" disabled={loading} onClick={finish}>
              {loading ? "Saving…" : "Start tracking →"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
