"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Session } from "next-auth";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard, Users, Wallet, MessageSquareWarning,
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
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { id: "warga", label: "Data Warga", icon: Users, href: "/dashboard/warga" },
  { id: "kas", label: "Kas RT", icon: Wallet, href: "/dashboard/kas" },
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
  { id: "voting", label: "Voting", icon: Vote, href: "/dashboard/voting" },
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
  const [openDropdown, setOpenDropdown] = useState<string | null>("surat");
  const isClientRt11 = typeof window !== "undefined" && (
    window.location.href.includes("11") ||
    window.location.hostname.includes("11") ||
    window.location.href.toLowerCase().includes("rt11")
  );

  const [identity, setIdentity] = useState({
    rt_name: isClientRt11 ? "RT 11" : "RT 04",
    rw_name: isClientRt11 ? "RW 16" : "RW 016",
    app_title: "SMART RT",
    logo_url: isClientRt11 ? "/images/logo-rt11.jpg" : "/images/logo-rt.png",
  });

  useEffect(() => {
    try {
      const cachedIdentity = localStorage.getItem("app_identity");
      const cachedLogo = localStorage.getItem("app_logo_url");
      if (cachedIdentity) {
        const parsed = JSON.parse(cachedIdentity);
        if (isClientRt11 && (parsed.logo_url?.includes("logo-rt.png") || parsed.logo_url?.includes("logo.png"))) {
          parsed.logo_url = "/images/logo-rt11.jpg";
          parsed.rt_name = "RT 11";
          parsed.rw_name = "RW 16";
        }
        setIdentity(parsed);
      } else if (cachedLogo) {
        const logo = isClientRt11 && (cachedLogo.includes("logo-rt.png") || cachedLogo.includes("logo.png"))
          ? "/images/logo-rt11.jpg"
          : cachedLogo;
        setIdentity((prev) => ({ ...prev, logo_url: logo }));
      }
    } catch { }

    const fetchIdentity = async () => {
      try {
        const res = await fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data && data.logo_url) {
            let finalLogo = data.logo_url;
            if (isClientRt11 && (finalLogo.includes("logo-rt.png") || finalLogo.includes("logo.png"))) {
              finalLogo = "/images/logo-rt11.jpg";
            }
            const resolved = {
              rt_name: data.rt_name || (isClientRt11 ? "RT 11" : "RT 04"),
              rw_name: data.rw_name || (isClientRt11 ? "RW 16" : "RW 016"),
              app_title: data.app_title || "SMART RT",
              logo_url: finalLogo,
            };
            setIdentity(resolved);
            try {
              localStorage.setItem("app_logo_url", resolved.logo_url);
              localStorage.setItem("app_identity", JSON.stringify({ ...resolved, wilayah_name: data.wilayah_name || "MARGAHAYU" }));
            } catch { }
          }
        }
      } catch { }
    };

    fetchIdentity();

    const handleCustomChange = (e: any) => {
      if (e?.detail?.logo_url) {
        setIdentity((prev) => ({ ...prev, logo_url: e.detail.logo_url }));
      } else {
        fetchIdentity();
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "app_logo_url" && e.newValue) {
        setIdentity((prev) => ({ ...prev, logo_url: e.newValue! }));
      }
    };
    window.addEventListener("app_logo_changed", handleCustomChange);
    window.addEventListener("app_identity_changed", handleCustomChange);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", fetchIdentity);

    const pollInterval = setInterval(fetchIdentity, 5000);

    return () => {
      window.removeEventListener("app_logo_changed", handleCustomChange);
      window.removeEventListener("app_identity_changed", handleCustomChange);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", fetchIdentity);
      clearInterval(pollInterval);
    };
  }, []);

  const isActive = (href?: string) => href ? pathname === href || pathname.startsWith(href + "/") : false;

  return (
    <div className="glass-panel border-y-0 border-l-0 rounded-none h-full flex flex-col w-64">
      {/* Header */}
      <div className="p-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-full border border-white/20 overflow-hidden bg-black/40 shrink-0 shadow-md">
            <img src={identity.logo_url} alt="Logo" className="w-full h-full object-cover" />
          </div>
          <div className="truncate">
            <h1 className="text-base font-black tracking-wider uppercase truncate">
              {identity.app_title.slice(0, 5)}
              <span className="text-blue-300">{identity.app_title.slice(5) || "RT"}</span>
            </h1>
            <p className="text-[10px] text-white/60 font-bold uppercase tracking-wider truncate">
              {identity.rt_name} {identity.rw_name}
            </p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="md:hidden text-white/60 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {menus.filter(m => !m.adminOnly || (session.user as { role?: string })?.role === "admin").map((menu) => (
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
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-sm ${isActive(menu.href) || (menu.submenus && menu.submenus.some(s => isActive(s.href)))
                  ? "bg-white/20 shadow-inner"
                  : "hover:bg-white/10"
                }`}
            >
              <div className="flex items-center gap-3">
                <menu.icon className="w-4 h-4" />
                <span className="font-medium">{menu.label}</span>
              </div>
              {menu.submenus && (
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-300 ${openDropdown === menu.id ? "rotate-180" : ""}`}
                />
              )}
            </button>

            {menu.submenus && openDropdown === menu.id && (
              <div className="ml-4 mt-1 space-y-1 border-l border-white/10 pl-3">
                {menu.submenus.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => { router.push(sub.href); onClose?.(); }}
                    className={`w-full text-left text-xs px-3 py-2 rounded-lg transition-all duration-200 ${isActive(sub.href)
                        ? "bg-white/15 text-white font-medium"
                        : "text-white/70 hover:text-white hover:bg-white/10"
                      }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* User info + Logout */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold"
            style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
            {session.user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{session.user?.name}</p>
            <p className="text-xs text-white/50 capitalize">
              {(session.user as { role?: string })?.role || "warga"}
            </p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>
    </div>
  );
}
