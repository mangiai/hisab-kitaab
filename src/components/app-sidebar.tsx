"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { APP_NAV, isNavActive } from "@/lib/nav";
import { NavIcon } from "@/components/nav-icon";
import { createClient } from "@/lib/supabase/client";

export function AppSidebar() {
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
    <aside className="sidebar">
      <Link href="/overview" className="sidebar-logo group">
        <span className="gradient-text text-xl font-extrabold tracking-tight">Hisab Kitaab</span>
        <span className="logo-dot" aria-hidden />
      </Link>

      <nav className="mt-8 flex flex-1 flex-col gap-1">
        {APP_NAV.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${active ? "sidebar-link-active" : ""}`}
            >
              <NavIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {email && (
          <p className="mb-2 truncate px-3 text-[10px] text-[var(--muted)]" title={email}>
            {email}
          </p>
        )}
        <button type="button" onClick={signOut} className="sidebar-link w-full text-left">
          <span className="text-base">👋</span>
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
