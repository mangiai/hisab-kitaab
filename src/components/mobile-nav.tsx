"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAV, isNavActive } from "@/lib/nav";
import { NavIcon } from "@/components/nav-icon";

/** Compact nav for viewports where the sidebar collapses */
export function MobileNav() {
  const pathname = usePathname();
  const items = APP_NAV.slice(0, 5);

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {items.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`mobile-nav-link ${active ? "mobile-nav-link-active" : ""}`}
          >
            <NavIcon name={item.icon} className="h-5 w-5" />
            <span className="text-[10px] font-semibold">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
