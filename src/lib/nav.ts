export type NavItem = {
  href: string;
  label: string;
  icon: "overview" | "transactions" | "uploads" | "accounts" | "categories" | "insights" | "settings";
};

export const APP_NAV: NavItem[] = [
  { href: "/overview", label: "Overview", icon: "overview" },
  { href: "/transactions", label: "Transactions", icon: "transactions" },
  { href: "/upload", label: "Uploads", icon: "uploads" },
  { href: "/accounts", label: "Accounts", icon: "accounts" },
  { href: "/categories", label: "Categories", icon: "categories" },
  { href: "/insights", label: "Insights", icon: "insights" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/overview") return pathname === "/overview" || pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}
