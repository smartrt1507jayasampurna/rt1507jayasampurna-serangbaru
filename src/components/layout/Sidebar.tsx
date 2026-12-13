"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Session } from "next-auth";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Users,
  Wallet,
  Receipt,
  MessageSquareWarning,
  Package,
  FileText,
  Vote,
  ChevronDown,
  LogOut,
  X,
  Settings,
  Image as ImageIcon,
  Siren,
  Video,
  ShieldCheck,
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
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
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
      { id: "surat-tidak-mampu", label: "Surat Tidak Mampu", href: "/dashboard/surat/tidak-mampu" },
      { id: "surat-nikah", label: "Surat Pengantar Nikah", href: "/dashboard/surat/nikah" },
    ],
  },
  { id: "darurat", label: "Pusat Darurat", icon: Siren, href: "/dashboard/darurat" },
  { id: "cctv", label: "CCTV Wilayah", icon: Video, href: "/dashboard/cctv" },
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
        .catch(() => {});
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
  const firstName = session.user?.name?.split(" ")[0] || "Warga";

  return (
    <div className="clay-sidebar h-full flex flex-col w-64 text-white md:rounded-[28px] overflow-hidden">
      {/* Top 3D Clay Medallion + Brand */}
      <div className="px-5 pt-6 pb-4 flex flex-col items-center text-center relative shrink-0">
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Tutup Menu"
            className="md:hidden absolute top-4 right-4 text-white/80 hover:text-white p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="w-16 h-16 rounded-full bg-white p-1.5 shadow-[0_10px_24px_rgba(30,27,75,0.22),inset_0_2px_4px_rgba(255,255,255,1)] mb-3 overflow-hidden">
          <img
            src={identity.logo_url}
            alt="Logo RT"
            className="w-full h-full object-cover rounded-full"
          />
        </div>
        <h1 className="text-lg font-extrabold tracking-tight text-white truncate max-w-full">
          {identity.app_title}
        </h1>
        <p className="text-xs text-white/85 font-medium mt-0.5 truncate max-w-full">
          Halo, {firstName}! 👋
        </p>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3.5 py-2 space-y-1 overflow-y-auto">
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
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-all duration-200 text-sm ${
                    active
                      ? "bg-white text-[#1E1B4B] font-bold shadow-[0_8px_18px_rgba(30,27,75,0.18)]"
                      : "text-white/90 hover:bg-white/15 hover:text-white font-medium"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <menu.icon
                      className={`w-4 h-4 ${
                        active ? "text-[#5B52E5] stroke-[2.4]" : "text-white/85"
                      }`}
                    />
                    <span>{menu.label}</span>
                  </div>
                  {menu.submenus && (
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-300 ${
                        openDropdown === menu.id ? "rotate-180" : ""
                      } ${active ? "text-[#5B52E5]" : "text-white/75"}`}
                    />
                  )}
                </button>

                {menu.submenus && openDropdown === menu.id && (
                  <div className="ml-5 mt-1 space-y-0.5 border-l-2 border-white/25 pl-3">
                    {menu.submenus.map((sub) => {
                      const subActive = isActive(sub.href);
                      return (
                        <button
                          key={sub.id}
                          onClick={() => {
                            router.push(sub.href);
                            onClose?.();
                          }}
                          className={`w-full text-left text-xs px-3 py-2 rounded-xl transition-all duration-200 ${
                            subActive
                              ? "bg-white text-[#1E1B4B] font-bold shadow-sm"
                              : "text-white/80 hover:text-white hover:bg-white/15"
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

      {/* Bottom Peach Clay Card (matching "Go Premium" card in Image 1) + Logout */}
      <div className="p-3.5 space-y-2.5 shrink-0">
        <div className="rounded-3xl p-3.5 text-center bg-gradient-to-br from-[#FFE2E6] to-[#FFC3CF] text-[#1E1B4B] shadow-[0_10px_24px_rgba(30,27,75,0.18),inset_0_2px_4px_rgba(255,255,255,0.8)]">
          <div className="w-10 h-10 mx-auto rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-white flex items-center justify-center shadow-[0_6px_12px_rgba(245,158,11,0.35),inset_0_2px_3px_rgba(255,255,255,0.5)] mb-2">
            <ShieldCheck className="w-5 h-5 stroke-[2.4]" />
          </div>
          <p className="text-xs font-extrabold text-[#1E1B4B]">
            {identity.rt_name} • {identity.rw_name}
          </p>
          <p className="text-[10px] text-[#6B2D48] mt-0.5 leading-snug">
            Siaga keamanan &amp; layanan warga 24 jam
          </p>
          <button
            onClick={() => {
              router.push("/dashboard/darurat");
              onClose?.();
            }}
            className="mt-2.5 w-full py-1.5 px-3 rounded-full bg-gradient-to-b from-[#FB7185] to-[#EC4899] text-white text-[11px] font-bold shadow-[0_6px_14px_rgba(236,72,153,0.35),inset_0_1px_2px_rgba(255,255,255,0.5)] hover:brightness-105 active:scale-95 transition-all"
          >
            Pusat Darurat
          </button>
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-2xl text-xs font-bold text-white bg-white/15 hover:bg-white/25 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar ({userRole === "admin" ? "Admin" : "Warga"})
        </button>
      </div>
    </div>
  );
}
