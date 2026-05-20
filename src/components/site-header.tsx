"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/overview", label: "Overview" },
  { href: "/upload", label: "Upload" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setEmail(user?.email ?? null);
    });
  }, []);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/overview" className="shrink-0 text-base font-extrabold sm:text-lg">
          <span className="gradient-text">Hisab Kitaab</span>
        </Link>
        <nav className="flex flex-1 items-center justify-end gap-0.5 overflow-x-auto sm:gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`shrink-0 rounded-full px-2.5 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm ${
                pathname === l.href
                  ? "bg-[var(--primary)]/20 text-[var(--primary-glow)]"
                  : "text-[var(--muted)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/accounts"
            className={`shrink-0 rounded-full px-2.5 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm ${
              pathname === "/accounts"
                ? "bg-[var(--primary)]/20 text-[var(--primary-glow)]"
                : "text-[var(--muted)]"
            }`}
          >
            Accounts
          </Link>
          {email && (
            <button
              type="button"
              onClick={signOut}
              className="btn-ghost ml-1 shrink-0 px-2 py-1 text-xs"
            >
              Out
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
