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
import { useIdentity } from "@/lib/useIdentity";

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
  "/dashboard/log": "Log Aktivitas",
};

function getPageTitle(pathname: string, fallbackTitle: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith("/dashboard/surat")) return "Layanan Surat";
  return fallbackTitle;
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
  const identity = useIdentity();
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
      activeBg: "bg-[#C21875]",
      activeIcon: "text-[#C21875]",
      active: pathname === "/dashboard",
      onClick: () => router.push("/dashboard"),
    },
    {
      id: "iuran",
      label: "Iuran",
      icon: Receipt,
      activeBg: "bg-[#F59E0B]",
      activeIcon: "text-[#F59E0B]",
      active: pathname.startsWith("/dashboard/iuran") || pathname.startsWith("/dashboard/kas"),
      onClick: () => router.push("/dashboard/iuran"),
    },
    {
      id: "laporan",
      label: "Laporan",
      icon: MessageSquare,
      activeBg: "bg-[#F97316]",
      activeIcon: "text-[#F97316]",
      active: pathname.startsWith("/dashboard/laporan"),
      onClick: () => router.push("/dashboard/laporan"),
    },
    {
      id: "more",
      label: "Menu",
      icon: LayoutGrid,
      activeBg: "bg-[#7C3AED]",
      activeIcon: "text-[#7C3AED]",
      active: isMobileOpen,
      onClick: () => setIsMobileOpen(true),
    },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#ECE9FA] md:p-3 lg:p-4 gap-0 md:gap-3.5 text-[#1E1B4B]">
      {/* Mobile Sidebar Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-[#1E1B4B]/45 backdrop-blur-[2px] z-40 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar (272px proportional width so labels never clip) */}
      <aside
        className={`fixed md:relative z-50 md:z-20 h-full transition-transform duration-300 ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        style={{ width: "272px" }}
      >
        <Sidebar session={session} onClose={() => setIsMobileOpen(false)} />
      </aside>

      {/* Warm Cream Main Clay Window */}
      <main className="flex-1 flex flex-col overflow-y-auto relative min-w-0 bg-[#FAF7F2] md:rounded-[28px] md:border-2 md:border-white md:shadow-[0_18px_45px_rgba(30,27,75,0.08)]">
        {/* Banner Alert Darurat Aktif */}
        <ActiveAlertBanner userRole={userRole} />

        {/* Sub-page Header Bar */}
        {!isHome && (
          <div className="clay-sidebar text-white px-4 py-3 md:px-6 flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-2.5 relative z-10 min-w-0">
              <button
                onClick={() => setIsMobileOpen(true)}
                aria-label="Buka Menu"
                className="md:hidden w-10 h-10 rounded-full bg-white text-[#5B52E5] shadow-md flex items-center justify-center shrink-0 active:scale-95 transition-transform"
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                aria-label="Kembali ke Beranda"
                className="w-10 h-10 rounded-full bg-white text-[#5B52E5] shadow-md flex items-center justify-center shrink-0 active:scale-95 transition-transform"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold leading-tight text-white truncate">
                  {getPageTitle(pathname, identity.app_title)}
                </h1>
                <p className="text-[11px] text-white/85 hidden sm:block">
                  Portal Digital Warga • {identity.app_title} ({identity.rt_name})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 relative z-10 shrink-0">
              <div
                className="w-10 h-10 rounded-full border-2 border-white bg-white/25 flex items-center justify-center text-xs font-extrabold text-white shadow-sm"
                title={userName}
              >
                {userName.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        )}

        {/* Page Body */}
        <div
          className={`flex-1 ${isHome
              ? "px-3.5 pt-4 pb-28 md:p-6 md:pb-24"
              : "p-4 pb-28 md:p-6 md:pb-24 portal-subpage"
            }`}
        >
          {children}
        </div>

        {/* Floating Panic Button */}
        <PanicButtonModal userName={userName} />

        {/* Mobile Bottom Navigation Bar — Proportional & Finger-Friendly */}
        <nav
          aria-label="Navigasi Utama"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#EBE5DD] shadow-[0_-8px_28px_rgba(30,27,75,0.08)] px-2.5 py-2 print-hidden"
        >
          <div className="grid grid-cols-4 items-center max-w-md mx-auto gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={item.onClick}
                  className={`flex flex-col items-center justify-center min-h-[52px] py-1.5 px-1 rounded-2xl transition-all active:scale-95 ${item.active
                      ? `${item.activeBg} text-white shadow-md`
                      : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
                    }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center mb-0.5 ${item.active
                        ? `bg-white ${item.activeIcon} shadow-xs`
                        : "text-slate-600"
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5 stroke-[2.4]" />
                  </span>
                  <span className="text-[11px] font-bold leading-tight">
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
