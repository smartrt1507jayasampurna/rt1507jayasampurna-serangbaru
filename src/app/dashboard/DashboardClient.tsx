"use client";
// Trigger rebuild

import { useState } from "react";
import { Session } from "next-auth";
import Sidebar from "@/components/layout/Sidebar";
import { Menu } from "lucide-react";

export default function DashboardClient({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session;
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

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
      <main className="flex-1 overflow-y-auto">
        <div className="md:hidden flex items-center gap-3 p-4 glass-panel border-b">
          <button onClick={() => setIsMobileOpen(true)}>
            <Menu className="w-6 h-6 text-white" />
          </button>
          <h1 className="text-lg font-bold">SMART<span className="text-blue-300">RT</span></h1>
        </div>
        <div className="p-4 md:p-6">{children}</div>
      </main>
    </div>
  );
}
