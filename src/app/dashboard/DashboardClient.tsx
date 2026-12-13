"use client";

import { useState, useEffect } from "react";
import { Session } from "next-auth";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import {
  Menu,
  Home,
  Receipt,
  MessageSquare,
  LayoutGrid,
  ArrowLeft,
} from "lucide-react";
import PanicButtonModal from "@/components/panic/PanicButtonModal";
import ActiveAlertBanner from "@/components/panic/ActiveAlertBanner";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/warga": "Data Warga & KK",
  "/dashboard/kas": "Kas RT",
  "/dashboard/iuran": "Iuran Warga",
  "/dashboard/laporan": "Laporan Warga",
  "/dashboard/inventaris": "Inventaris RT",
  "/dashboard/darurat": "Pusat Darurat",
  "/dashboard/cctv": "CCTV Wilayah",
  "/dashboard/voting": "E-Voting RT",
  "/dashboard/galeri": "Galeri Kegiatan",
  "/dashboard/pengaturan": "Pengaturan RT",
};

function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith("/dashboard/surat")) return "Layanan Surat";
  return "Smart RT";
}

export default function DashboardClient({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session;
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const userRole = (session?.user as { role?: string } | undefined)?.role || "warga";
  const userName = session?.user?.name || "Warga RT";
  const isHome = pathname === "/dashboard";

  // Allow DashboardView hero menu button to open mobile sidebar drawer
  useEffect(() => {
    const handleOpenMenu = () => setIsMobileOpen(true);
    window.addEventListener("open-portal-menu", handleOpenMenu);
    return () => window.removeEventListener("open-portal-menu", handleOpenMenu);
  }, []);

  const navItems = [
    {
      id: "home",
      label: "Beranda",
      icon: Home,
      active: pathname === "/dashboard",
      onClick: () => router.push("/dashboard"),
    },
    {
      id: "iuran",
      label: "Iuran",
      icon: Receipt,
      active: pathname.startsWith("/dashboard/iuran") || pathname.startsWith("/dashboard/kas"),
      onClick: () => router.push("/dashboard/iuran"),
    },
    {
      id: "laporan",
      label: "Laporan",
      icon: MessageSquare,
      active: pathname.startsWith("/dashboard/laporan"),
      onClick: () => router.push("/dashboard/laporan"),
    },
    {
      id: "more",
      label: "Menu",
      icon: LayoutGrid,
      active: isMobileOpen,
      onClick: () => setIsMobileOpen(true),
    },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#ECE9FA] md:p-3 lg:p-4 gap-0 md:gap-3.5 text-[#1E1B4B]">
      {/* Mobile Sidebar Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-[#1E1B4B]/40 backdrop-blur-[2px] z-40 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:relative z-50 md:z-20 h-full transition-transform duration-300 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
        style={{ width: "256px" }}
      >
        <Sidebar session={session} onClose={() => setIsMobileOpen(false)} />
      </aside>

      {/* Warm Cream Main Clay Window (matching Image 1) */}
      <main className="flex-1 flex flex-col overflow-y-auto relative min-w-0 bg-[#FAF7F2] md:rounded-[28px] md:border-2 md:border-white md:shadow-[0_18px_45px_rgba(30,27,75,0.08)]">
        {/* Banner Alert Darurat Aktif */}
        <ActiveAlertBanner userRole={userRole} />

        {/* Sub-page Header Bar (Home renders its own full header matching Image 1) */}
        {!isHome && (
          <div className="clay-sidebar text-white px-4 py-3.5 md:px-6 flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-2.5 relative z-10">
              <button
                onClick={() => setIsMobileOpen(true)}
                aria-label="Buka Menu"
                className="md:hidden p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
              >
                <Menu className="w-5 h-5 text-white" />
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                aria-label="Kembali ke Beranda"
                className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold leading-tight text-white">
                  {getPageTitle(pathname)}
                </h1>
                <p className="text-[11px] text-white/80 hidden sm:block">
                  Portal Digital Warga • Smart RT
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 relative z-10">
              <div
                className="w-9 h-9 rounded-full border-2 border-white bg-white/25 flex items-center justify-center text-xs font-extrabold text-white shadow-sm"
                title={userName}
              >
                {userName.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        )}

        {/* Page Body */}
        <div
          className={`flex-1 ${
            isHome
              ? "px-3.5 pt-3.5 pb-24 md:p-6 md:pb-8"
              : "p-4 pb-24 md:p-6 md:pb-10 portal-subpage"
          }`}
        >
          {children}
        </div>

        {/* Floating Panic Button */}
        <PanicButtonModal userName={userName} />

        {/* Mobile Bottom Navigation Bar (3D Cream Clay Dock for HP) */}
        <nav
          aria-label="Navigasi Utama"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#EBE5DD] shadow-[0_-8px_28px_rgba(30,27,75,0.08)] px-2 py-1.5 print-hidden"
        >
          <div className="grid grid-cols-4 items-center max-w-md mx-auto gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={item.onClick}
                  className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all ${
                    item.active
                      ? "bg-[#EEF0FF] text-[#5B52E5] shadow-[inset_0_1px_2px_rgba(255,255,255,0.9)]"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 mb-0.5 ${
                      item.active ? "stroke-[2.4]" : "stroke-[1.9]"
                    }`}
                  />
                  <span
                    className={`text-[11px] leading-tight ${
                      item.active ? "font-bold text-[#5B52E5]" : "font-medium"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </main>
    </div>
  );
}
