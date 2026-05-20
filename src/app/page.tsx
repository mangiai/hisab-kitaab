import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:py-20">
        <section className="text-center">
          <p className="pill mx-auto bg-[var(--primary)]/15 text-[var(--primary-glow)]">
            Track · Save · Grow
          </p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-6xl">
            <span className="gradient-text">Hisab Kitaab</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-[var(--muted)] sm:text-lg">
            PKR personal finance for Pakistan. Upload Meezan or Faysal statements, AI sorts every
            payment type, and your dashboard shows where the bag goes.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link href="/auth/login" className="btn-primary w-full max-w-xs sm:w-auto">
              Get started
            </Link>
            <Link href="/auth/login" className="btn-ghost w-full max-w-xs px-6 py-3 sm:w-auto">
              Sign in
            </Link>
          </div>
        </section>

        <section className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { emoji: "🔐", title: "Secure auth", desc: "Supabase magic link" },
            { emoji: "🤖", title: "AI categories", desc: "OpenRouter reads every txn" },
            { emoji: "📅", title: "Import periods", desc: "Last month · 6mo · year" },
            { emoji: "💳", title: "Payment types", desc: "POS · card · transfers · inward" },
            { emoji: "📈", title: "Live charts", desc: "Daily & monthly credit/debit" },
            { emoji: "🏦", title: "Multi-account", desc: "Default + optional extras" },
          ].map((f) => (
            <div key={f.title} className="glass">
              <p className="text-2xl">{f.emoji}</p>
              <h3 className="mt-2 font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">{f.desc}</p>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
