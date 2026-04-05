import React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNavBar } from "@/components/layout/top-nav-bar";
import { SidebarProvider } from "@/hooks/useSidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen transition-colors duration-300"
        style={{ backgroundColor: 'var(--color-background)', color: 'var(--color-on-surface)' }}>
        <Sidebar />
        {/* Desktop: push content right of sidebar */}
        <div className="lg:ml-64 min-h-screen flex flex-col">
          <TopNavBar />
          <main className="flex-1">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
