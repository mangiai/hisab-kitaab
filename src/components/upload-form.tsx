"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { BankCode } from "@/lib/csv/types";
import type { ParseApiResponse } from "@/lib/api-types";
import { IMPORT_PERIODS, type ImportPeriod } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { UploadStep } from "@/components/upload-stepper";

const BANKS: { code: BankCode; label: string }[] = [
  { code: "meezan", label: "Meezan Bank" },
  { code: "faysal", label: "Faysal Bank" },
  { code: "generic", label: "Auto-detect" },
];

type Props = {
  onStepChange?: (step: UploadStep) => void;
  onAnalyzing?: () => void;
  onComplete?: () => void;
};

export function UploadForm({ onStepChange, onAnalyzing, onComplete }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);
  const [bank, setBank] = useState<BankCode>("meezan");
  const [importPeriod, setImportPeriod] = useState<ImportPeriod>("last_6_months");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<{ id: string; name: string; is_default: boolean }[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [useAi, setUseAi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase
        .from("bank_accounts")
        .select("id, name, is_default, bank_code")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false });
      if (data?.length) {
        setAccounts(data);
        const fromUrl = searchParams.get("account");
        const picked =
          fromUrl && data.some((a) => a.id === fromUrl)
            ? data.find((a) => a.id === fromUrl)!
            : data.find((a) => a.is_default) ?? data[0];
        setAccountId(picked.id);
        const bc = picked.bank_code as BankCode;
        if (bc !== "generic") setBank(bc);
      }
    });
  }, [searchParams]);

  function setStep(step: UploadStep) {
    onStepChange?.(step);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setStatus(null);

    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Choose a CSV or Excel (.xlsx) file");
      return;
    }

    setLoading(true);
    setStep(1);
    try {
      onAnalyzing?.();
      setStep(2);
      setStatus("Reading file & categorizing (rules)…");
      const body = new FormData();
      body.append("file", file);
      body.append("bank", bank);
      body.append("importPeriod", importPeriod);

      const res = await fetch("/api/parse-statement", { method: "POST", body });
      const json = (await res.json()) as ParseApiResponse & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Upload failed");

      setStep(3);
      setStatus(`Saving ${json.transactionCount} transactions…`);
      const saveRes = await fetch("/api/imports/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: json,
          fileName: file.name,
          importPeriod,
          bankAccountId: accountId,
        }),
      });
      const saved = await saveRes.json();
      if (!saveRes.ok) throw new Error(saved.error ?? "Save failed");

      if (useAi && saved.importId) {
        setStatus("AI refining categories in background…");
        fetch("/api/imports/enrich-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ importId: saved.importId }),
        }).catch(() => {});
      }

      onComplete?.();
      setStep(4);
      router.push("/overview");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep(1);
    } finally {
      setLoading(false);
      setStatus(null);
    }
  }

  const periodHint = IMPORT_PERIODS.find((p) => p.value === importPeriod)?.hint;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {accounts.length > 0 ? (
        <div>
          <label className="mb-1 block text-sm font-semibold">Select account</label>
          <select
            className="input-field"
            value={accountId ?? ""}
            onChange={(e) => setAccountId(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.is_default ? " (default)" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-[var(--muted)]">
            <a href="/accounts" className="text-[var(--accent)] underline">
              Manage accounts
            </a>
          </p>
        </div>
      ) : (
        <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
          Add an account first in{" "}
          <a href="/accounts" className="underline">
            Accounts
          </a>
          .
        </p>
      )}

      <div>
        <label className="mb-1 block text-sm font-semibold">Statement period</label>
        <select
          className="input-field"
          value={importPeriod}
          onChange={(e) => setImportPeriod(e.target.value as ImportPeriod)}
        >
          {IMPORT_PERIODS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        {periodHint && <p className="mt-1 text-xs text-[var(--muted)]">{periodHint}</p>}
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold">Bank format</label>
        <select
          className="input-field"
          value={bank}
          onChange={(e) => setBank(e.target.value as BankCode)}
        >
          {BANKS.map((b) => (
            <option key={b.code} value={b.code}>
              {b.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold">Statement file</label>
        <div
          className="upload-zone cursor-pointer"
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => e.key === "Enter" && fileRef.current?.click()}
          role="button"
          tabIndex={0}
        >
          <p className="text-3xl">📂</p>
          <p className="mt-2 font-semibold">Upload your statement</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Drag & drop <strong>CSV</strong> or <strong>Excel (.xlsx)</strong> here, or click to
            browse
          </p>
          {fileName && (
            <p className="mt-3 text-sm font-semibold text-[var(--primary-glow)]">{fileName}</p>
          )}
        </div>
        <input
          ref={fileRef}
          name="file"
          type="file"
          accept=".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          required
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border)] p-3">
        <input
          type="checkbox"
          checked={useAi}
          onChange={(e) => setUseAi(e.target.checked)}
          className="mt-1"
        />
        <span className="text-sm">
          <span className="font-semibold">AI category pass</span> (optional, runs after save —
          dashboard loads in a few seconds)
        </span>
      </label>

      {status && (
        <p className="animate-pulse text-sm text-[var(--primary-glow)]">{status}</p>
      )}
      {error && (
        <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>
      )}

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={loading || !accountId}>
          {loading ? "Working…" : "Continue →"}
        </button>
      </div>
    </form>
  );
}
