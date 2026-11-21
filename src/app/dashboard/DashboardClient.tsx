"use client";
// Trigger rebuild

import { useState } from "react";
import { Session } from "next-auth";
import Sidebar from "@/components/layout/Sidebar";
import { Menu } from "lucide-react";
import PanicButtonModal from "@/components/panic/PanicButtonModal";
import ActiveAlertBanner from "@/components/panic/ActiveAlertBanner";

export default function DashboardClient({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session;
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const userRole = (session?.user as any)?.role || "warga";
  const userName = session?.user?.name || "Warga RT";

  return (
    <div className="flex h-screen overflow-hidden">
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      <aside
        className={`fixed md:relative z-30 h-full transition-transform duration-300 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
        style={{ width: "256px" }}
      >
        <Sidebar session={session} onClose={() => setIsMobileOpen(false)} />
      </aside>
      <main className="flex-1 flex flex-col overflow-y-auto relative">
        {/* Banner Alert Darurat Aktif */}
        <ActiveAlertBanner userRole={userRole} />

        <div className="md:hidden flex items-center gap-3 p-4 glass-panel border-b shrink-0">
          <button onClick={() => setIsMobileOpen(true)}>
            <Menu className="w-6 h-6 text-white" />
          </button>
          <h1 className="text-lg font-bold">SMART<span className="text-blue-300">RT</span></h1>
        </div>

        <div className="p-4 md:p-6 flex-1">{children}</div>

        {/* Floating Panic Button */}
        <PanicButtonModal userName={userName} />
      </main>
    </div>
  );
}
