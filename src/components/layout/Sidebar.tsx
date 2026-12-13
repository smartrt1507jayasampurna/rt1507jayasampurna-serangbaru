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
  pillBg: string;
  iconColor: string;
  submenus?: { id: string; label: string; href: string }[];
  adminOnly?: boolean;
}

const menus: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
    pillBg: "bg-[#C21875]",
    iconColor: "text-[#C21875]",
  },
  {
    id: "warga",
    label: "Data Warga",
    icon: Users,
    href: "/dashboard/warga",
    pillBg: "bg-[#1E73BE]",
    iconColor: "text-[#1E73BE]",
  },
  {
    id: "kas",
    label: "Kas RT",
    icon: Wallet,
    href: "/dashboard/kas",
    pillBg: "bg-[#10A37F]",
    iconColor: "text-[#10A37F]",
  },
  {
    id: "iuran",
    label: "Iuran Warga",
    icon: Receipt,
    href: "/dashboard/iuran",
    pillBg: "bg-[#F59E0B]",
    iconColor: "text-[#F59E0B]",
  },
  {
    id: "laporan",
    label: "Laporan",
    icon: MessageSquareWarning,
    href: "/dashboard/laporan",
    pillBg: "bg-[#F97316]",
    iconColor: "text-[#F97316]",
  },
  {
    id: "inventaris",
    label: "Inventaris",
    icon: Package,
    href: "/dashboard/inventaris",
    pillBg: "bg-[#84CC16]",
    iconColor: "text-[#65A30D]",
  },
  {
    id: "surat",
    label: "Layanan Surat",
    icon: FileText,
    pillBg: "bg-[#34A853]",
    iconColor: "text-[#34A853]",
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
  {
    id: "darurat",
    label: "Pusat Darurat",
    icon: Siren,
    href: "/dashboard/darurat",
    pillBg: "bg-[#E11D48]",
    iconColor: "text-[#E11D48]",
  },
  {
    id: "cctv",
    label: "CCTV Wilayah",
    icon: Video,
    href: "/dashboard/cctv",
    pillBg: "bg-[#0EA5E9]",
    iconColor: "text-[#0EA5E9]",
  },
  {
    id: "voting",
    label: "E-Voting RT",
    icon: Vote,
    href: "/dashboard/voting",
    pillBg: "bg-[#7C3AED]",
    iconColor: "text-[#7C3AED]",
  },
  {
    id: "galeri",
    label: "Galeri Foto",
    icon: ImageIcon,
    href: "/dashboard/galeri",
    pillBg: "bg-[#2C3E50]",
    iconColor: "text-[#2C3E50]",
  },
  {
    id: "pengaturan",
    label: "Pengaturan",
    icon: Settings,
    href: "/dashboard/pengaturan",
    pillBg: "bg-[#7E22CE]",
    iconColor: "text-[#7E22CE]",
    adminOnly: true,
  },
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
    <div className="clay-sidebar h-full flex flex-col w-full text-white md:rounded-[28px] overflow-hidden">
      {/* Top 3D Clay Medallion + Brand */}
      <div className="px-5 pt-5 pb-3.5 flex flex-col items-center text-center relative shrink-0">
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Tutup Menu"
            className="md:hidden absolute top-4 right-4 text-white/90 hover:text-white p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="w-14 h-14 rounded-full bg-white p-1 shadow-[0_10px_24px_rgba(30,27,75,0.22),inset_0_2px_4px_rgba(255,255,255,1)] mb-2.5 overflow-hidden">
          <img
            src={identity.logo_url}
            alt="Logo RT"
            className="w-full h-full object-cover rounded-full"
          />
        </div>
        <h1 className="text-base font-extrabold tracking-tight text-white">
          {identity.app_title}
        </h1>
        <p className="text-[11px] text-white/85 font-medium mt-0.5">
          Halo, {firstName}! 👋 • {identity.rt_name}
        </p>
      </div>

      {/* Navigation List — Image 2 Pill Style with Clear Spacing */}
      <nav className="flex-1 px-3.5 py-2 space-y-2.5 overflow-y-auto">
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
                  className={`pill-btn w-full justify-between text-[13px] ${menu.pillBg} ${
                    active
                      ? "ring-2 ring-white shadow-[0_8px_18px_rgba(15,23,42,0.3)] scale-[1.01]"
                      : "opacity-95 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`pill-icon-circle ${menu.iconColor}`}>
                      <menu.icon className="w-4 h-4 stroke-[2.4]" />
                    </span>
                    <span className="font-bold tracking-wide text-white text-left leading-snug">
                      {menu.label}
                    </span>
                  </div>
                  {menu.submenus && (
                    <ChevronDown
                      className={`w-4 h-4 text-white shrink-0 transition-transform duration-300 ${
                        openDropdown === menu.id ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </button>

                {menu.submenus && openDropdown === menu.id && (
                  <div className="ml-4 mt-2 space-y-2 border-l-2 border-white/30 pl-3">
                    {menu.submenus.map((sub) => {
                      const subActive = isActive(sub.href);
                      return (
                        <button
                          key={sub.id}
                          onClick={() => {
                            router.push(sub.href);
                            onClose?.();
                          }}
                          className={`w-full text-left text-xs px-3.5 py-2.5 min-h-[38px] rounded-full transition-all duration-200 ${
                            subActive
                              ? "bg-white text-[#1E1B4B] font-bold shadow-sm"
                              : "bg-white/15 text-white hover:bg-white/25 font-medium"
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

      {/* Bottom Action Pills (Image 2 Style) */}
      <div className="p-3.5 space-y-2.5 shrink-0 border-t border-white/15 bg-black/5">
        <button
          onClick={() => {
            router.push("/dashboard/darurat");
            onClose?.();
          }}
          className="pill-btn w-full bg-[#EC4899] text-xs justify-start"
        >
          <span className="pill-icon-circle text-[#EC4899]">
            <ShieldCheck className="w-4 h-4 stroke-[2.4]" />
          </span>
          <span className="font-bold tracking-wide text-white">
            Siaga Darurat {identity.rt_name}
          </span>
        </button>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="pill-btn w-full bg-[#E11D48] text-xs justify-start"
        >
          <span className="pill-icon-circle text-[#E11D48]">
            <LogOut className="w-4 h-4 stroke-[2.4]" />
          </span>
          <span className="font-bold tracking-wide text-white">
            Keluar ({userRole === "admin" ? "Admin" : "Warga"})
          </span>
        </button>
      </div>
    </div>
  );
}
