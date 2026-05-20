import { AppSidebar } from "@/components/app-sidebar";
import { MobileNav } from "@/components/mobile-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-layout">
      <AppSidebar />
      <div className="app-main">
        {children}
        <MobileNav />
      </div>
    </div>
  );
}
