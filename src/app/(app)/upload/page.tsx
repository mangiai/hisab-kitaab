"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { UploadForm } from "@/components/upload-form";
import { UploadStepper, type UploadStep } from "@/components/upload-stepper";

export default function UploadPage() {
  const [step, setStep] = useState<UploadStep>(1);

  return (
    <>
      <PageHeader
        title="Bank statements"
        description="Import transactions from CSV or Excel. Supports HBL, Meezan, UBL, Faysal, and more — no PDF-only lock-in."
      >
        <Link href="/upload" className="btn-ghost text-sm">
          Upload history (soon)
        </Link>
      </PageHeader>

      <div className="mx-auto max-w-2xl">
        <UploadStepper current={step} />
        <div className="bento bento-glow">
          <h2 className="text-lg font-bold">Upload statement</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Select an account and drop your <strong>CSV</strong> or <strong>XLSX</strong> file. We
            extract, categorize with AI, and save to your Supabase kitaab.
          </p>
          <div className="mt-6">
            <UploadForm
              onStepChange={setStep}
              onAnalyzing={() => setStep(2)}
              onComplete={() => setStep(4)}
            />
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-[var(--muted)]">
          Max 10MB · .csv, .xls, .xlsx · Privacy: files stay in your account
        </p>
      </div>
    </>
  );
}
