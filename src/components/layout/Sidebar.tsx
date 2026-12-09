"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Session } from "next-auth";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard, Users, Wallet, Receipt, MessageSquareWarning,
  Package, FileText, Vote, ChevronDown, LogOut, X, Settings, Image as ImageIcon,
  Siren, Video
} from "lucide-react";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  href?: string;
  submenus?: { id: string; label: string; href: string }[];
  adminOnly?: boolean;
}

const menus: MenuItem[] = [
  { id: "dashboard", label: "Beranda", icon: LayoutDashboard, href: "/dashboard" },
  { id: "warga", label: "Data Warga", icon: Users, href: "/dashboard/warga" },
  { id: "kas", label: "Kas RT", icon: Wallet, href: "/dashboard/kas" },
  { id: "iuran", label: "Iuran Warga", icon: Receipt, href: "/dashboard/iuran" },
  { id: "laporan", label: "Laporan", icon: MessageSquareWarning, href: "/dashboard/laporan" },
  { id: "inventaris", label: "Inventaris", icon: Package, href: "/dashboard/inventaris" },
  {
    id: "surat",
    label: "Layanan Surat",
    icon: FileText,
    submenus: [
      { id: "surat-dokumentasi", label: "Dokumentasi Surat", href: "/dashboard/surat/dokumentasi" },
      { id: "surat-pengantar", label: "Surat Pengantar RT/RW", href: "/dashboard/surat/pengantar" },
      { id: "surat-domisili", label: "Surat Keterangan Domisili", href: "/dashboard/surat/domisili" },
      { id: "surat-usaha", label: "Surat Keterangan Usaha", href: "/dashboard/surat/usaha" },
      { id: "surat-pindah", label: "Surat Pindah Domisili", href: "/dashboard/surat/pindah" },
      { id: "surat-kematian", label: "Surat Keterangan Kematian", href: "/dashboard/surat/kematian" },
      { id: "surat-tidak-mampu", label: "Surat Keterangan Tidak Mampu", href: "/dashboard/surat/tidak-mampu" },
      { id: "surat-nikah", label: "Surat Pengantar Nikah", href: "/dashboard/surat/nikah" },
    ],
  },
  { id: "darurat", label: "Pusat Darurat", icon: Siren, href: "/dashboard/darurat" },
  { id: "cctv", label: "CCTV Lingkungan", icon: Video, href: "/dashboard/cctv" },
  { id: "voting", label: "E-Voting RT", icon: Vote, href: "/dashboard/voting" },
  { id: "galeri", label: "Galeri Foto", icon: ImageIcon, href: "/dashboard/galeri" },
  { id: "pengaturan", label: "Pengaturan", icon: Settings, href: "/dashboard/pengaturan", adminOnly: true },
];

export default function Sidebar({
  session,
  onClose,
}: {
  session: Session;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [openDropdown, setOpenDropdown] = useState<string | null>(
    pathname.startsWith("/dashboard/surat") ? "surat" : null
  );
  const [identity, setIdentity] = useState({
    rt_name: "RT 04",
    rw_name: "RW 016",
    app_title: "SMART RT",
    logo_url: "/images/logo-rt.png",
  });

  useEffect(() => {
    const fetchIdentity = () => {
      fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.logo_url) {
            setIdentity({
              rt_name: data.rt_name || "RT 04",
              rw_name: data.rw_name || "RW 016",
              app_title: data.app_title || "SMART RT",
              logo_url: data.logo_url || "/images/logo-rt.png",
            });
          }
        })
        .catch(() => { });
    };

    fetchIdentity();
    window.addEventListener("identity-updated", fetchIdentity);
    window.addEventListener("focus", fetchIdentity);
    return () => {
      window.removeEventListener("identity-updated", fetchIdentity);
      window.removeEventListener("focus", fetchIdentity);
    };
  }, []);

  const isActive = (href?: string) => {
    if (!href) return false;
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const userRole = (session.user as { role?: string })?.role || "warga";

  return (
    <div className="bg-white border-r border-slate-200/80 h-full flex flex-col w-64 shadow-sm">
      {/* Portal Brand Header */}
      <div className="portal-hero-gradient p-5 flex items-center justify-between text-white shrink-0">
        <div className="flex items-center gap-3 overflow-hidden relative z-10">
          <div className="w-10 h-10 rounded-full border-2 border-white/70 overflow-hidden bg-white/20 shrink-0 shadow-md">
            <img src={identity.logo_url} alt="Logo" className="w-full h-full object-cover" />
          </div>
          <div className="truncate">
            <h1 className="text-base font-extrabold tracking-wide uppercase truncate text-white">
              {identity.app_title}
            </h1>
            <p className="text-[11px] text-white/80 font-semibold uppercase tracking-wider truncate">
              {identity.rt_name} • {identity.rw_name}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Tutup Menu"
            className="md:hidden relative z-10 text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/15 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {menus
          .filter((m) => !m.adminOnly || userRole === "admin")
          .map((menu) => {
            const active =
              isActive(menu.href) ||
              (menu.submenus ? menu.submenus.some((s) => isActive(s.href)) : false);

            return (
              <div key={menu.id}>
                <button
                  onClick={() => {
                    if (menu.submenus) {
                      setOpenDropdown(openDropdown === menu.id ? null : menu.id);
                    } else if (menu.href) {
                      router.push(menu.href);
                      onClose?.();
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm ${active
                      ? "bg-indigo-50 text-indigo-700 font-semibold shadow-xs"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <menu.icon
                      className={`w-4 h-4 ${active ? "text-indigo-600" : "text-slate-400"
                        }`}
                    />
                    <span>{menu.label}</span>
                  </div>
                  {menu.submenus && (
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${openDropdown === menu.id ? "rotate-180 text-indigo-600" : ""
                        }`}
                    />
                  )}
                </button>

                {menu.submenus && openDropdown === menu.id && (
                  <div className="ml-5 mt-1 space-y-0.5 border-l-2 border-indigo-100 pl-3">
                    {menu.submenus.map((sub) => {
                      const subActive = isActive(sub.href);
                      return (
                        <button
                          key={sub.id}
                          onClick={() => {
                            router.push(sub.href);
                            onClose?.();
                          }}
                          className={`w-full text-left text-xs px-3 py-2 rounded-lg transition-all duration-200 ${subActive
                              ? "bg-indigo-50 text-indigo-700 font-semibold"
                              : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                            }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
      </nav>

      {/* User info + Logout */}
      <div className="p-3.5 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-3 mb-3 px-1">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm shrink-0"
            style={{ background: "linear-gradient(135deg, #3B5BDB, #6D28D9)" }}
          >
            {session.user?.name?.charAt(0).toUpperCase() || "W"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{session.user?.name}</p>
            <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
              {userRole === "admin" ? "Pengurus RT" : "Warga"}
            </span>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar Akun
        </button>
      </div>
    </div>
  );
}
