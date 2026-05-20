"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [tab, setTab] = useState<"profile" | "preferences" | "billing">("profile");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setEmail(user.email ?? "");
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .single();
      setName(profile?.display_name ?? "");
    });
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("profiles").update({ display_name: name.trim() }).eq("id", user.id);
    }
    setSaving(false);
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const tabs = [
    { id: "profile" as const, label: "Profile" },
    { id: "preferences" as const, label: "Preferences" },
    { id: "billing" as const, label: "Billing" },
  ];

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your account settings, preferences, and billing."
      />

      <div className="mb-6 inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === t.id ? "bg-[var(--card)] text-[var(--text)]" : "text-[var(--muted)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="max-w-xl space-y-6">
          <form onSubmit={saveProfile} className="bento space-y-4">
            <div>
              <h2 className="font-bold">Profile information</h2>
              <p className="text-sm text-[var(--muted)]">Update your account details.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Email</label>
              <input className="input-field opacity-70" value={email} readOnly />
              <p className="mt-1 text-xs text-[var(--muted)]">Email cannot be changed here.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Full name</label>
              <input
                className="input-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </form>

          <div className="bento flex items-center justify-between gap-4">
            <div>
              <h2 className="font-bold">Session</h2>
              <p className="text-sm text-[var(--muted)]">Sign out on this device.</p>
            </div>
            <button type="button" onClick={signOut} className="btn-ghost">
              Logout
            </button>
          </div>

          <div className="bento border-red-500/30 bg-red-500/5">
            <h2 className="font-bold text-[var(--danger)]">Danger zone</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Reset data and delete account — wired when Supabase admin flows are ready.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn-ghost text-[var(--danger)]" disabled>
                Reset data
              </button>
              <button type="button" className="rounded-full bg-red-600/80 px-4 py-2 text-sm font-bold text-white" disabled>
                Delete account
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "preferences" && (
        <div className="bento max-w-xl">
          <p className="text-sm text-[var(--muted)]">
            PKR display, emergency buffer, fixed costs — coming with investment capacity settings.
          </p>
        </div>
      )}

      {tab === "billing" && (
        <div className="bento max-w-xl">
          <p className="text-sm text-[var(--muted)]">Hisab Kitaab is OSS — no billing yet. Stay tuned.</p>
        </div>
      )}
    </>
  );
}
