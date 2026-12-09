"use client";

import { useState, useEffect } from "react";
import { Session } from "next-auth";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import {
  Menu,
  Home,
  Calendar,
  MessageSquare,
  LayoutGrid,
  ArrowLeft,
} from "lucide-react";
import PanicButtonModal from "@/components/panic/PanicButtonModal";
import ActiveAlertBanner from "@/components/panic/ActiveAlertBanner";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Smart RT Portal",
  "/dashboard/warga": "Data Warga & KK",
  "/dashboard/kas": "Kas RT",
  "/dashboard/iuran": "Iuran Warga",
  "/dashboard/laporan": "Laporan Warga",
  "/dashboard/inventaris": "Inventaris RT",
  "/dashboard/darurat": "Pusat Darurat",
  "/dashboard/cctv": "CCTV Lingkungan",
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

  // Allow DashboardView hero hamburger button to open mobile sidebar drawer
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
      icon: Calendar,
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
      label: "Lainnya",
      icon: LayoutGrid,
      active: isMobileOpen,
      onClick: () => setIsMobileOpen(true),
    },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6fc] text-slate-900">
      {/* Mobile Sidebar Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-40 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:relative z-50 md:z-20 h-full transition-transform duration-300 ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        style={{ width: "256px" }}
      >
        <Sidebar session={session} onClose={() => setIsMobileOpen(false)} />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto relative min-w-0">
        {/* Banner Alert Darurat Aktif */}
        <ActiveAlertBanner userRole={userRole} />

        {/* Sub-page Header Bar (Home renders its own full hero header like reference UI) */}
        {!isHome && (
          <div className="portal-hero-gradient text-white px-4 py-3.5 md:px-6 flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-3 relative z-10">
              <button
                onClick={() => setIsMobileOpen(true)}
                aria-label="Buka Menu"
                className="md:hidden p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
              >
                <Menu className="w-5 h-5 text-white" />
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                aria-label="Kembali ke Beranda"
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-base sm:text-lg font-bold leading-tight text-white">
                  {getPageTitle(pathname)}
                </h1>
                <p className="text-[11px] text-white/75 hidden sm:block">
                  Portal Digital Warga • Smart RT
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 relative z-10">
              <div
                className="w-8 h-8 rounded-full border-2 border-white/70 bg-white/20 flex items-center justify-center text-xs font-bold text-white shadow-sm"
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
              ? "px-0 pb-24 md:p-6 md:pb-10"
              : "p-4 pb-24 md:p-6 md:pb-10 portal-subpage"
            }`}
        >
          {children}
        </div>

        {/* Floating Panic Button */}
        <PanicButtonModal userName={userName} />

        {/* Mobile Bottom Navigation Bar (Matching Reference UI) */}
        <nav
          aria-label="Navigasi Utama"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,23,42,0.06)] px-2 py-1.5 print-hidden"
        >
          <div className="grid grid-cols-4 items-center max-w-md mx-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={item.onClick}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${item.active
                      ? "text-indigo-600"
                      : "text-slate-500 hover:text-slate-800"
                    }`}
                >
                  <Icon
                    className={`w-5 h-5 mb-0.5 ${item.active ? "stroke-[2.4]" : "stroke-[1.8]"
                      }`}
                  />
                  <span
                    className={`text-[11px] leading-tight ${item.active ? "font-bold text-indigo-600" : "font-medium"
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
