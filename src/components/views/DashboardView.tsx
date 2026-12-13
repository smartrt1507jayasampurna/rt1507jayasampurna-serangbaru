"use client";

import { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  FileText,
  Wallet,
  Package,
  X,
  Menu,
  Bell,
  Search,
  Receipt,
  MessageSquareWarning,
  Image as ImageIcon,
  Video,
  Vote,
  Siren,
  Send,
  Settings,
  UserCheck,
  Plus,
  ArrowRight,
  LogOut,
  TrendingUp,
  Megaphone,
  ChevronRight,
} from "lucide-react";
import { signOut } from "next-auth/react";

const emptySubscribe = () => () => {};

interface KasItem {
  id: string;
  tanggal: string;
  keterangan: string;
  tipe: string;
  jumlah: number;
}

interface InventarisItem {
  id: string;
  nama?: string;
  namaBarang?: string;
  jumlah: number;
  satuan?: string;
  status?: string;
}

interface WargaItem {
  id: string;
  nama: string;
  nik: string;
  tanggalLahir: string;
  jenisKelamin: string;
  golonganDarah?: string;
}

interface Laporan {
  id: string;
  tanggal: string;
  pelapor: string;
  kategori: string;
  deskripsi?: string;
  status: string;
}

interface SuratRequest {
  id: string;
  type: string;
  status: string;
  pemohon: string;
  userId: string;
  tanggal: string;
  createdAt?: string;
}

interface Props {
  userName: string;
  userRole: string;
  currentUserId: string;
  wargaCount: number;
  suratRequests: SuratRequest[];
  saldoKas: number;
  totalPemasukan: number;
  totalPengeluaran: number;
  inventarisCount: number;
  recentKas: KasItem[];
  recentInventaris: InventarisItem[];
  recentLaporan: Laporan[];
  demographics: {
    totalKK: number;
    totalLaki: number;
    totalPerempuan: number;
    ageGroups: {
      balita: { m: number; f: number; t: number };
      anak: { m: number; f: number; t: number };
      remaja: { m: number; f: number; t: number };
      dewasa: { m: number; f: number; t: number };
      lansia: { m: number; f: number; t: number };
    };
    bloodGroups: Record<string, number>;
  };
  wargaList: WargaItem[];
  logoUrl?: string;
}

const SURAT_SHORTCUTS = [
  { label: "Dokumentasi Surat", href: "/dashboard/surat/dokumentasi" },
  { label: "Surat Pengantar RT/RW", href: "/dashboard/surat/pengantar" },
  { label: "Surat Keterangan Domisili", href: "/dashboard/surat/domisili" },
  { label: "Surat Keterangan Usaha", href: "/dashboard/surat/usaha" },
  { label: "Surat Pindah Domisili", href: "/dashboard/surat/pindah" },
  { label: "Surat Keterangan Kematian", href: "/dashboard/surat/kematian" },
  { label: "Surat Tidak Mampu", href: "/dashboard/surat/tidak-mampu" },
  { label: "Surat Pengantar Nikah", href: "/dashboard/surat/nikah" },
];

export default function DashboardView({
  userName,
  userRole,
  wargaCount,
  suratRequests: initialSurats,
  saldoKas,
  totalPemasukan,
  inventarisCount,
  recentKas,
  recentLaporan: initialLaporan,
  demographics,
  wargaList,
  logoUrl: initialLogoUrl,
}: Props) {
  const router = useRouter();
  const [polledSurats, setPolledSurats] = useState<SuratRequest[] | null>(null);
  const [polledLaporan, setPolledLaporan] = useState<Laporan[] | null>(null);
  const suratRequests = polledSurats ?? initialSurats;
  const recentLaporan = polledLaporan ?? initialLaporan;
  const isAdmin = userRole === "admin";

  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const greeting = mounted
    ? (() => {
        const hour = new Date().getHours();
        return hour < 12
          ? "Selamat Pagi"
          : hour < 15
          ? "Selamat Siang"
          : hour < 18
          ? "Selamat Sore"
          : "Selamat Malam";
      })()
    : "Selamat Datang";

  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [chartTab, setChartTab] = useState<"donut" | "grid">("donut");

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [selectedWarga, setSelectedWarga] = useState<WargaItem[]>([]);

  const [identity, setIdentity] = useState({
    rt_name: "RT 04",
    rw_name: "RW 016",
    app_title: "SMART RT",
    logo_url: initialLogoUrl || "/images/logo-rt.png",
  });

  useEffect(() => {
    const fetchIdentity = () => {
      fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data) {
            setIdentity((prev) => ({
              rt_name: data.rt_name || prev.rt_name,
              rw_name: data.rw_name || prev.rw_name,
              app_title: data.app_title || prev.app_title,
              logo_url: data.logo_url || prev.logo_url,
            }));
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

  // Polling surat real-time
  useEffect(() => {
    const fetchSurat = async () => {
      try {
        const res = await fetch(`/api/surat?t=${Date.now()}`);
        if (res.ok) setPolledSurats(await res.json());
      } catch {}
    };
    const interval = setInterval(fetchSurat, 5000);
    return () => clearInterval(interval);
  }, []);

  // Polling laporan real-time
  useEffect(() => {
    const fetchLaporan = async () => {
      try {
        const res = await fetch(`/api/laporan?t=${Date.now()}`);
        if (res.ok) setPolledLaporan((await res.json()).slice(0, 5));
      } catch {}
    };
    const interval = setInterval(fetchLaporan, 8000);
    return () => clearInterval(interval);
  }, []);

  const getAge = (birth: string) => {
    const now = new Date();
    const birthDate = new Date(birth);
    if (isNaN(birthDate.getTime())) return 0;
    let age = now.getFullYear() - birthDate.getFullYear();
    const m = now.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const maskNik = (nik: string) => {
    if (!nik) return "";
    if (nik.length <= 5) return nik;
    return nik.slice(0, 5) + "*".repeat(nik.length - 5);
  };

  const showWargaByAge = (group: string, label: string) => {
    const filtered: WargaItem[] = [];
    wargaList.forEach((w) => {
      const age = getAge(w.tanggalLahir);
      if (group === "balita" && age <= 10) filtered.push(w);
      else if (group === "anak" && age > 10 && age <= 20) filtered.push(w);
      else if (group === "remaja" && age > 20 && age <= 30) filtered.push(w);
      else if (group === "dewasa" && age > 30 && age <= 50) filtered.push(w);
      else if (group === "lansia" && age > 50) filtered.push(w);
    });
    setSelectedWarga(filtered);
    setModalTitle(`Daftar Warga: ${label}`);
    setModalOpen(true);
  };

  const showWargaByBlood = (type: string) => {
    const filtered = wargaList.filter((w) => (w.golonganDarah || "TIDAK TAHU") === type);
    setSelectedWarga(filtered);
    setModalTitle(`Daftar Warga: Golongan Darah ${type}`);
    setModalOpen(true);
  };

  const suratProses = suratRequests.filter((s) => s.status === "Sedang di Proses").length;
  const laporanBaru = recentLaporan.filter((l) => l.status === "Baru" || l.status === "Diproses").length;
  const notifCount = suratProses + laporanBaru;

  const quickServices = useMemo(
    () => [
      {
        id: "warga",
        title: "Warga",
        href: "/dashboard/warga",
        icon: Users,
        tileBg: "bg-[#EFEAFF]",
        iconGrad: "from-[#8B5CF6] to-[#6D28D9]",
        keywords: "warga penduduk kk nik",
      },
      {
        id: "iuran",
        title: "Iuran",
        href: "/dashboard/iuran",
        icon: Receipt,
        tileBg: "bg-[#FFF1E6]",
        iconGrad: "from-[#FB923C] to-[#EA580C]",
        keywords: "iuran tagihan bulanan",
      },
      {
        id: "kas",
        title: "Kas RT",
        href: "/dashboard/kas",
        icon: Wallet,
        tileBg: "bg-[#E6F2FF]",
        iconGrad: "from-[#60A5FA] to-[#2563EB]",
        keywords: "kas uang saldo transaksi",
      },
      {
        id: "surat",
        title: "Surat",
        href: "/dashboard/surat/dokumentasi",
        icon: FileText,
        tileBg: "bg-[#E6FAEE]",
        iconGrad: "from-[#34D399] to-[#059669]",
        keywords: "surat domisili pengantar",
      },
      {
        id: "laporan",
        title: "Laporan",
        href: "/dashboard/laporan",
        icon: MessageSquareWarning,
        tileBg: "bg-[#FFEAF2]",
        iconGrad: "from-[#F472B6] to-[#DB2777]",
        keywords: "laporan aduan keluhan",
      },
      {
        id: "inventaris",
        title: "Aset",
        href: "/dashboard/inventaris",
        icon: Package,
        tileBg: "bg-[#FFF8DC]",
        iconGrad: "from-[#FBBF24] to-[#D97706]",
        keywords: "inventaris barang aset",
      },
      {
        id: "galeri",
        title: "Galeri",
        href: "/dashboard/galeri",
        icon: ImageIcon,
        tileBg: "bg-[#EBF4FF]",
        iconGrad: "from-[#38BDF8] to-[#0284C7]",
        keywords: "galeri foto kegiatan",
      },
      {
        id: "cctv",
        title: "CCTV",
        href: "/dashboard/cctv",
        icon: Video,
        tileBg: "bg-[#E5FCFA]",
        iconGrad: "from-[#2DD4BF] to-[#0D9488]",
        keywords: "cctv kamera keamanan",
      },
      {
        id: "voting",
        title: "Voting",
        href: "/dashboard/voting",
        icon: Vote,
        tileBg: "bg-[#F3EBFF]",
        iconGrad: "from-[#A78BFA] to-[#7C3AED]",
        keywords: "voting pemilihan ketua",
      },
      {
        id: "darurat",
        title: "Darurat",
        href: "/dashboard/darurat",
        icon: Siren,
        tileBg: "bg-[#FFEAEA]",
        iconGrad: "from-[#FB7185] to-[#E11D48]",
        keywords: "darurat sos panic",
      },
      {
        id: "buat-surat",
        title: "Ajukan",
        href: "/dashboard/surat/pengantar",
        icon: Send,
        tileBg: "bg-[#E8FCEF]",
        iconGrad: "from-[#4ADE80] to-[#16A34A]",
        keywords: "buat ajukan surat cepat",
      },
      {
        id: "pengaturan",
        title: isAdmin ? "Setting" : "Arsip",
        href: isAdmin ? "/dashboard/pengaturan" : "/dashboard/surat/dokumentasi",
        icon: isAdmin ? Settings : UserCheck,
        tileBg: "bg-[#ECEFFF]",
        iconGrad: "from-[#818CF8] to-[#4F46E5]",
        keywords: "pengaturan setting akun",
      },
    ],
    [isAdmin]
  );

  // Recent combined activity for "Recent Orders" style card
  const activityFeed = useMemo(() => {
    const surats = suratRequests.slice(0, 4).map((s) => ({
      id: `surat-${s.id}`,
      title: s.type,
      meta: `${s.pemohon} • ${s.tanggal || "Terbaru"}`,
      status: s.status,
      href: "/dashboard/surat/dokumentasi",
      kind: "surat" as const,
    }));
    const laporans = recentLaporan.slice(0, 4).map((l) => ({
      id: `laporan-${l.id}`,
      title: `Laporan ${l.kategori}`,
      meta: `${l.pelapor} • ${(() => {
        const d = new Date(l.tanggal);
        return isNaN(d.getTime()) ? "Terbaru" : d.toLocaleDateString("id-ID");
      })()}`,
      status: l.status,
      href: "/dashboard/laporan",
      kind: "laporan" as const,
    }));
    return [...surats, ...laporans].slice(0, 4);
  }, [suratRequests, recentLaporan]);

  // Age chart bars matching "Sales Overview" colorful 3D rounded bars
  const ageChartBars = useMemo(() => {
    const items = [
      { key: "balita", label: "0-10", fullLabel: "0-10 Thn", count: demographics.ageGroups.balita.t, grad: "from-[#B794F4] to-[#8B5CF6]" },
      { key: "anak", label: "11-20", fullLabel: "11-20 Thn", count: demographics.ageGroups.anak.t, grad: "from-[#F9A8D4] to-[#EC4899]" },
      { key: "remaja", label: "21-30", fullLabel: "21-30 Thn", count: demographics.ageGroups.remaja.t, grad: "from-[#FDBA74] to-[#F97316]" },
      { key: "dewasa", label: "31-50", fullLabel: "31-50 Thn", count: demographics.ageGroups.dewasa.t, grad: "from-[#FDE047] to-[#EAB308]" },
      { key: "lansia", label: ">50", fullLabel: "> 50 Thn", count: demographics.ageGroups.lansia.t, grad: "from-[#6EE7B7] to-[#10B981]" },
    ];
    const maxCount = Math.max(1, ...items.map((i) => i.count));
    return items.map((item) => ({
      ...item,
      heightPct: Math.max(18, Math.round((item.count / maxCount) * 100)),
    }));
  }, [demographics]);

  // Donut chart slices matching "Top Categories"
  const donutSegments = useMemo(() => {
    const palette = [
      { label: "Gol. A", key: "A", color: "#8B5CF6" },
      { label: "Gol. B", key: "B", color: "#F472B6" },
      { label: "Gol. AB", key: "AB", color: "#FBBF24" },
      { label: "Gol. O", key: "O", color: "#34D399" },
      { label: "Lainnya", key: "TIDAK TAHU", color: "#60A5FA" },
    ];
    const total = Math.max(
      1,
      palette.reduce((sum, p) => sum + (demographics.bloodGroups[p.key] || 0), 0)
    );
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const raw = palette.map((p) => {
      const value = demographics.bloodGroups[p.key] || 0;
      return {
        ...p,
        value,
        pct: Math.round((value / total) * 100),
      };
    });
    const segments = raw.reduce<Array<(typeof raw)[number] & { dashArray: string; dashOffset: number }>>((acc, item) => {
      const prevFraction = acc.reduce((s, x) => s + x.value / total, 0);
      const fraction = item.value / total;
      acc.push({
        ...item,
        dashArray: `${fraction * circumference} ${circumference}`,
        dashOffset: -prevFraction * circumference,
      });
      return acc;
    }, []);
    return { segments, hasData: palette.some((p) => (demographics.bloodGroups[p.key] || 0) > 0) };
  }, [demographics]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { services: [], warga: [], surat: [] };
    return {
      services: quickServices.filter(
        (item) => item.title.toLowerCase().includes(q) || item.keywords.includes(q)
      ),
      warga: wargaList
        .filter((w) => w.nama?.toLowerCase().includes(q) || w.nik?.includes(q))
        .slice(0, 4),
      surat: SURAT_SHORTCUTS.filter((s) => s.label.toLowerCase().includes(q)),
    };
  }, [searchQuery, quickServices, wargaList]);

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto space-y-4 sm:space-y-5"
    >
      {/* 1. TOP HEADER BAR (Matching Image 1 + Mobile Stack Search) */}
      <header className="relative z-30">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Hamburger (HP) + Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-portal-menu"))}
              aria-label="Buka Menu"
              className="md:hidden w-10 h-10 rounded-full bg-white shadow-[0_6px_14px_rgba(30,27,75,0.08)] border border-white flex items-center justify-center text-[#1E1B4B] active:scale-95 transition-transform shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] tracking-tight truncate">
                Dashboard
              </h1>
            </div>
          </div>

          {/* Desktop Center Search Pill */}
          <div className="hidden md:flex flex-1 max-w-md mx-4 relative">
            <div className="w-full rounded-full bg-white shadow-[0_6px_16px_rgba(30,27,75,0.06)] border border-white px-4 py-2.5 flex items-center gap-2.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari warga, surat, kas, layanan..."
                className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus Pencarian"
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Clay Bell + Periwinkle Avatar */}
          <div className="flex items-center gap-2.5 shrink-0 relative">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifMenu((p) => !p);
                  setShowProfileMenu(false);
                }}
                aria-label="Notifikasi"
                className="relative w-10 h-10 rounded-full bg-white shadow-[0_6px_14px_rgba(30,27,75,0.08)] border border-white flex items-center justify-center text-[#6D5AE6] hover:scale-105 transition-transform"
              >
                <Bell className="w-5 h-5" />
                {notifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FB7185] text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-[#FAF7F2] shadow-sm">
                    {notifCount > 9 ? "9+" : notifCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 text-slate-900 overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-[#FAF7F2]">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">
                        Notifikasi ({notifCount})
                      </span>
                      <button
                        onClick={() => setShowNotifMenu(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {activityFeed.length === 0 ? (
                        <p className="p-4 text-xs text-slate-400 text-center">
                          Belum ada aktivitas terbaru.
                        </p>
                      ) : (
                        activityFeed.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => {
                              setShowNotifMenu(false);
                              router.push(item.href);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-[#F5F2FF] transition-colors flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#1E1B4B] truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {item.meta}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 shrink-0">
                              {item.status}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Avatar Circle */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu((p) => !p);
                  setShowNotifMenu(false);
                }}
                aria-label="Profil Pengguna"
                className="w-10 h-10 rounded-full bg-gradient-to-b from-[#8B93FA] to-[#6366F1] border-2 border-white shadow-[0_6px_14px_rgba(99,102,241,0.3)] flex items-center justify-center text-white font-extrabold text-sm hover:scale-105 transition-transform"
              >
                {userName.charAt(0).toUpperCase()}
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-60 bg-white rounded-3xl shadow-2xl border border-slate-100 text-slate-900 overflow-hidden z-50"
                  >
                    <div className="p-4 border-b border-slate-100 bg-[#FAF7F2]">
                      <p className="text-sm font-extrabold text-[#1E1B4B] truncate">{userName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {identity.rt_name} {identity.rw_name} •{" "}
                        <span className="font-bold text-indigo-600 uppercase">
                          {isAdmin ? "Pengurus RT" : "Warga"}
                        </span>
                      </p>
                    </div>
                    <div className="p-2 space-y-1">
                      {isAdmin && (
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            router.push("/dashboard/pengaturan");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-bold text-slate-700 hover:bg-[#F5F2FF] hover:text-indigo-700 transition-colors"
                        >
                          <Settings className="w-4 h-4" /> Pengaturan RT
                        </button>
                      )}
                      <button
                        onClick={() => signOut({ callbackUrl: "/login" })}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" /> Keluar Akun
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile Full-Width Search Pill (clean on HP!) */}
        <div className="md:hidden mt-3">
          <div className="w-full rounded-full bg-white shadow-[0_6px_16px_rgba(30,27,75,0.06)] border border-white px-4 py-2.5 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari warga, surat, kas, layanan..."
              className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Hapus Pencarian"
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Live Search Dropdown */}
        <AnimatePresence>
          {searchQuery.trim().length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mt-2 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden divide-y divide-slate-100 relative z-40"
            >
              {searchResults.services.length === 0 &&
              searchResults.surat.length === 0 &&
              searchResults.warga.length === 0 ? (
                <p className="p-4 text-xs text-slate-500 text-center">
                  Tidak ditemukan hasil untuk &ldquo;{searchQuery}&rdquo;
                </p>
              ) : (
                <>
                  {searchResults.services.map((srv) => (
                    <button
                      key={srv.id}
                      onClick={() => {
                        setSearchQuery("");
                        router.push(srv.href);
                      }}
                      className="w-full px-4 py-2.5 hover:bg-[#F5F2FF] flex items-center justify-between text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-8 h-8 rounded-xl bg-gradient-to-b ${srv.iconGrad} text-white flex items-center justify-center shadow-sm`}
                        >
                          <srv.icon className="w-4 h-4" />
                        </span>
                        <span className="text-xs font-bold text-[#1E1B4B]">{srv.title}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  ))}
                  {searchResults.surat.map((s) => (
                    <button
                      key={s.href}
                      onClick={() => {
                        setSearchQuery("");
                        router.push(s.href);
                      }}
                      className="w-full px-4 py-2.5 hover:bg-[#F5F2FF] flex items-center justify-between text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-gradient-to-b from-[#34D399] to-[#059669] text-white flex items-center justify-center shadow-sm">
                          <FileText className="w-4 h-4" />
                        </span>
                        <span className="text-xs font-bold text-[#1E1B4B]">{s.label}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  ))}
                  {searchResults.warga.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => {
                        setSearchQuery("");
                        router.push("/dashboard/warga");
                      }}
                      className="w-full px-4 py-2.5 hover:bg-[#F5F2FF] flex items-center justify-between text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                          {w.nama?.charAt(0)}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#1E1B4B]">{w.nama}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{maskNik(w.nik)}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-indigo-600">Data Warga</span>
                    </button>
                  ))}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. PINK-PEACH-LAVENDER HERO BANNER (Matching "Grow Your Online Store" in Image 1) */}
      <section className="rounded-3xl bg-gradient-to-r from-[#FCE6F2] via-[#FDE2E7] to-[#EDE9FE] border-2 border-white shadow-[0_14px_30px_-10px_rgba(244,114,182,0.22),inset_0_2px_6px_rgba(255,255,255,0.9)] p-4 sm:p-6 overflow-hidden relative">
        <div className="flex flex-row items-center justify-between gap-3 sm:gap-6">
          <div className="flex-1 min-w-0 z-10">
            <span className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/80 text-[#7C3AED] mb-2 shadow-xs">
              {identity.rt_name} • {identity.rw_name}
            </span>
            <h2 className="text-lg sm:text-[26px] font-extrabold text-[#1E1B4B] leading-snug">
              Kelola Warga &amp; <br className="hidden sm:inline" />
              Layanan {identity.rt_name}
            </h2>
            <p className="text-[11px] sm:text-sm text-[#4C3F6E] mt-1.5 leading-relaxed max-w-md">
              {greeting}, <span className="font-bold">{userName}</span>! Ajukan surat, pantau kas, dan cek iuran warga dengan mudah.
            </p>
            <div className="mt-3.5 sm:mt-4 flex flex-wrap items-center gap-2">
              <button
                onClick={() => router.push("/dashboard/surat/pengantar")}
                className="clay-btn-purple rounded-full px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[2.6]" />
                <span>Ajukan Surat</span>
              </button>
              <button
                onClick={() => router.push("/dashboard/kas")}
                className="rounded-full px-3.5 py-2 text-xs font-bold text-[#5B21B6] bg-white/85 hover:bg-white shadow-sm border border-white transition-all active:scale-95"
              >
                Lihat Kas
              </button>
            </div>
          </div>

          {/* Custom 3D Clay Community Illustration (SVG, responsive on HP & desktop) */}
          <div className="w-28 h-28 sm:w-44 sm:h-40 shrink-0 relative flex items-center justify-center">
            <svg viewBox="0 0 220 190" className="w-full h-full drop-shadow-[0_12px_18px_rgba(109,40,217,0.16)]" aria-hidden="true">
              <defs>
                <linearGradient id="clayRoof" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FB7185" />
                  <stop offset="100%" stopColor="#EC4899" />
                </linearGradient>
                <linearGradient id="clayWall" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFDF9" />
                  <stop offset="100%" stopColor="#F3E8FF" />
                </linearGradient>
                <linearGradient id="clayBox" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FDE047" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
                <linearGradient id="clayCard" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" />
                  <stop offset="100%" stopColor="#4F46E5" />
                </linearGradient>
                <linearGradient id="clayLeaf" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6EE7B7" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>

              {/* Soft shadow base */}
              <ellipse cx="110" cy="168" rx="82" ry="12" fill="rgba(109,40,217,0.12)" />

              {/* Potted plant on right */}
              <ellipse cx="182" cy="112" rx="14" ry="26" transform="rotate(14 182 112)" fill="url(#clayLeaf)" />
              <ellipse cx="166" cy="120" rx="11" ry="20" transform="rotate(-18 166 120)" fill="#34D399" />
              <rect x="160" y="136" width="34" height="26" rx="9" fill="#FDBA74" />

              {/* Main 3D Community House */}
              <rect x="46" y="76" width="110" height="86" rx="22" fill="url(#clayWall)" stroke="#FFFFFF" strokeWidth="3" />
              <path d="M32 82 L101 28 L170 82 Z" fill="url(#clayRoof)" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
              {/* Door & Windows */}
              <rect x="86" y="114" width="30" height="48" rx="12" fill="url(#clayCard)" />
              <circle cx="108" cy="138" r="3" fill="#FDE047" />
              <rect x="58" y="96" width="20" height="20" rx="6" fill="#BAE6FD" />
              <rect x="124" y="96" width="20" height="20" rx="6" fill="#BAE6FD" />

              {/* Cute 3D Gold Coin / Parcel on Left */}
              <rect x="20" y="122" width="40" height="36" rx="10" fill="url(#clayBox)" stroke="#FFFFFF" strokeWidth="2.5" />
              <path d="M34 137 Q40 144 46 137" fill="none" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />

              {/* Floating Stars */}
              <path d="M34 42 L38 50 L46 54 L38 58 L34 66 L30 58 L22 54 L30 50 Z" fill="#FACC15" />
              <path d="M182 40 L185 46 L191 49 L185 52 L182 58 L179 52 L173 49 L179 46 Z" fill="#FACC15" />
              <circle cx="152" cy="36" r="5" fill="#A78BFA" />
            </svg>
          </div>
        </div>
      </section>

      {/* 3. 4 PASTEL 3D KPI STAT CARDS (Matching Image 1's 4 Stat Cards) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Sky Blue - Saldo Kas */}
        <button
          onClick={() => router.push("/dashboard/kas")}
          className="text-left rounded-3xl p-3.5 sm:p-4 bg-gradient-to-br from-[#E6F1FF] to-[#D9EAFF] border-2 border-white shadow-[0_10px_24px_-8px_rgba(37,99,235,0.18),inset_0_2px_4px_rgba(255,255,255,0.9)] hover:-translate-y-0.5 transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#60A5FA] to-[#2563EB] text-white flex items-center justify-center shadow-[0_6px_14px_rgba(37,99,235,0.35),inset_0_2px_3px_rgba(255,255,255,0.45)] mb-2.5">
            <Wallet className="w-5 h-5" />
          </div>
          <p className="text-[11px] sm:text-xs font-semibold text-slate-600">Saldo Kas RT</p>
          <p className="text-base sm:text-xl font-extrabold text-[#1E1B4B] mt-0.5 truncate">
            Rp {saldoKas.toLocaleString("id-ID")}
          </p>
          <p className="text-[10px] sm:text-[11px] font-bold text-emerald-600 mt-1 flex items-center gap-1 truncate">
            <TrendingUp className="w-3 h-3 shrink-0" />
            <span>+Rp {totalPemasukan.toLocaleString("id-ID")}</span>
          </p>
        </button>

        {/* Card 2: Rose Pink - Layanan Surat */}
        <button
          onClick={() => router.push("/dashboard/surat/dokumentasi")}
          className="text-left rounded-3xl p-3.5 sm:p-4 bg-gradient-to-br from-[#FFEBF1] to-[#FFDEE8] border-2 border-white shadow-[0_10px_24px_-8px_rgba(236,72,153,0.18),inset_0_2px_4px_rgba(255,255,255,0.9)] hover:-translate-y-0.5 transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#F472B6] to-[#EC4899] text-white flex items-center justify-center shadow-[0_6px_14px_rgba(236,72,153,0.35),inset_0_2px_3px_rgba(255,255,255,0.45)] mb-2.5">
            <FileText className="w-5 h-5" />
          </div>
          <p className="text-[11px] sm:text-xs font-semibold text-slate-600">Layanan Surat</p>
          <p className="text-lg sm:text-2xl font-extrabold text-[#1E1B4B] mt-0.5">
            {suratRequests.length}
          </p>
          <p className="text-[10px] sm:text-[11px] font-bold text-pink-600 mt-1 truncate">
            {suratProses} sedang diproses
          </p>
        </button>

        {/* Card 3: Butter Cream - Total Warga */}
        <button
          onClick={() => router.push("/dashboard/warga")}
          className="text-left rounded-3xl p-3.5 sm:p-4 bg-gradient-to-br from-[#FFF6DC] to-[#FFEFC7] border-2 border-white shadow-[0_10px_24px_-8px_rgba(245,158,11,0.18),inset_0_2px_4px_rgba(255,255,255,0.9)] hover:-translate-y-0.5 transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#FBBF24] to-[#F59E0B] text-white flex items-center justify-center shadow-[0_6px_14px_rgba(245,158,11,0.35),inset_0_2px_3px_rgba(255,255,255,0.45)] mb-2.5">
            <Users className="w-5 h-5" />
          </div>
          <p className="text-[11px] sm:text-xs font-semibold text-slate-600">Total Warga</p>
          <p className="text-lg sm:text-2xl font-extrabold text-[#1E1B4B] mt-0.5">
            {wargaCount}
          </p>
          <p className="text-[10px] sm:text-[11px] font-bold text-amber-700 mt-1 truncate">
            {demographics.totalKK} Kepala Keluarga
          </p>
        </button>

        {/* Card 4: Mint Green - Inventaris */}
        <button
          onClick={() => router.push("/dashboard/inventaris")}
          className="text-left rounded-3xl p-3.5 sm:p-4 bg-gradient-to-br from-[#E3FAEE] to-[#D1F5E3] border-2 border-white shadow-[0_10px_24px_-8px_rgba(16,185,129,0.18),inset_0_2px_4px_rgba(255,255,255,0.9)] hover:-translate-y-0.5 transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#34D399] to-[#10B981] text-white flex items-center justify-center shadow-[0_6px_14px_rgba(16,185,129,0.35),inset_0_2px_3px_rgba(255,255,255,0.45)] mb-2.5">
            <Package className="w-5 h-5" />
          </div>
          <p className="text-[11px] sm:text-xs font-semibold text-slate-600">Inventaris RT</p>
          <p className="text-lg sm:text-2xl font-extrabold text-[#1E1B4B] mt-0.5">
            {inventarisCount}
          </p>
          <p className="text-[10px] sm:text-[11px] font-bold text-emerald-700 mt-1 truncate">
            Jenis barang aset
          </p>
        </button>
      </section>

      {/* 4. QUICK ACCESS ICON STRIP (4-col on HP, 6/12-col on Desktop so all RT features are 1 tap away) */}
      <section className="clay-card p-3.5 sm:p-4">
        <div className="flex items-center justify-between mb-3 px-0.5">
          <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
            Menu Layanan Cepat
          </h3>
          <span className="text-[11px] font-semibold text-indigo-600">
            12 Fitur Smart RT
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
          {quickServices.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => router.push(item.href)}
                className={`group flex flex-col items-center justify-center py-2.5 px-1.5 rounded-2xl ${item.tileBg} border border-white shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all`}
              >
                <div
                  className={`w-9 h-9 rounded-xl bg-gradient-to-b ${item.iconGrad} text-white flex items-center justify-center shadow-[0_5px_10px_rgba(15,23,42,0.14),inset_0_1px_2px_rgba(255,255,255,0.5)] mb-1.5`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-bold text-[#1E1B4B] truncate max-w-full">
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. CHARTS ROW (Matching "Sales Overview" Bar Chart + "Top Categories" Donut Chart in Image 1) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left: Colorful 3D Clay Bar Chart ("Sebaran Usia Warga") */}
        <div className="lg:col-span-7 clay-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
                Sebaran Usia Warga
              </h3>
              <p className="text-[11px] text-slate-500">
                L: {demographics.totalLaki} • P: {demographics.totalPerempuan} • {demographics.totalKK} KK
              </p>
            </div>
            <span className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-slate-200/70 text-slate-600 shadow-xs">
              Ketuk Bar
            </span>
          </div>

          {/* 3D Vertical Pastel Pill Bars */}
          <div className="h-44 sm:h-48 flex items-end justify-between gap-2.5 sm:gap-4 pt-6 pb-1 px-2 border-b border-slate-100">
            {ageChartBars.map((bar) => (
              <button
                key={bar.key}
                onClick={() => showWargaByAge(bar.key, bar.fullLabel)}
                className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
              >
                <span className="text-[11px] font-extrabold text-[#1E1B4B] mb-1.5 group-hover:scale-110 transition-transform">
                  {bar.count}
                </span>
                <div
                  className={`w-full max-w-[38px] rounded-t-xl rounded-b-lg bg-gradient-to-b ${bar.grad} shadow-[0_8px_16px_rgba(30,27,75,0.12),inset_0_2px_4px_rgba(255,255,255,0.55)] group-hover:brightness-105 group-active:scale-95 transition-all`}
                  style={{ height: `${bar.heightPct}%` }}
                />
              </button>
            ))}
          </div>

          <div className="flex justify-between gap-2.5 sm:gap-4 px-2 pt-2">
            {ageChartBars.map((bar) => (
              <span
                key={bar.key}
                className="flex-1 text-center text-[11px] font-bold text-slate-500"
              >
                {bar.label}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Multi-Color Pastel Donut Chart ("Komposisi Golongan Darah") */}
        <div className="lg:col-span-5 clay-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
              Golongan Darah
            </h3>
            <div className="flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-full border border-slate-200/70">
              <button
                onClick={() => setChartTab("donut")}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-colors ${
                  chartTab === "donut"
                    ? "bg-white text-[#5B52E5] shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Donut
              </button>
              <button
                onClick={() => setChartTab("grid")}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-colors ${
                  chartTab === "grid"
                    ? "bg-white text-[#5B52E5] shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Grid
              </button>
            </div>
          </div>

          {chartTab === "donut" ? (
            <div className="flex items-center justify-between gap-4 my-auto py-1">
              {/* SVG Donut Ring */}
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 drop-shadow-sm">
                  <circle
                    cx="50"
                    cy="50"
                    r="36"
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="16"
                  />
                  {donutSegments.hasData &&
                    donutSegments.segments.map((seg) =>
                      seg.value > 0 ? (
                        <circle
                          key={seg.key}
                          cx="50"
                          cy="50"
                          r="36"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="16"
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.dashOffset}
                          strokeLinecap="butt"
                        />
                      ) : null
                    )}
                </svg>
                <div className="absolute text-center">
                  <p className="text-base sm:text-lg font-extrabold text-[#1E1B4B]">
                    {wargaCount}
                  </p>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Warga</p>
                </div>
              </div>

              {/* Legend List (clickable!) */}
              <div className="flex-1 space-y-1.5 min-w-0">
                {donutSegments.segments.map((seg) => (
                  <button
                    key={seg.key}
                    onClick={() => showWargaByBlood(seg.key)}
                    className="w-full flex items-center justify-between text-xs px-2 py-1 rounded-xl hover:bg-[#FAF7F2] transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-semibold text-slate-700 truncate">
                        {seg.label}
                      </span>
                    </span>
                    <span className="font-extrabold text-[#1E1B4B] ml-2">
                      {seg.value} <span className="text-slate-400 font-semibold">({seg.pct}%)</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 my-auto">
              {donutSegments.segments.map((seg) => (
                <button
                  key={seg.key}
                  onClick={() => showWargaByBlood(seg.key)}
                  className="p-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3F0FA] border border-white shadow-xs text-left flex items-center justify-between transition-all active:scale-95"
                >
                  <div>
                    <p className="text-[11px] font-bold text-slate-500">{seg.label}</p>
                    <p className="text-lg font-extrabold text-[#1E1B4B]">{seg.value}</p>
                  </div>
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. BOTTOM LISTS ROW (Matching "Recent Orders" & "Best Selling Products" in Image 1) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Left: Recent Surat & Laporan */}
        <div className="clay-card p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
              Pengajuan &amp; Laporan
            </h3>
            <button
              onClick={() => router.push("/dashboard/surat/dokumentasi")}
              className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#FAF7F2] border border-slate-200/70 text-slate-600 hover:text-indigo-600 shadow-xs"
            >
              Lihat Semua
            </button>
          </div>

          <div className="space-y-2.5">
            {activityFeed.length === 0 ? (
              <p className="text-center py-8 text-xs text-slate-400 italic">
                Belum ada pengajuan surat atau laporan.
              </p>
            ) : (
              activityFeed.map((item) => {
                const badgeClass =
                  item.status === "Di Setujui" || item.status === "Selesai"
                    ? "bg-[#DCFCE7] text-[#15803D]"
                    : item.status === "Ditolak"
                    ? "bg-[#FFE4E6] text-[#BE123C]"
                    : item.status === "Sedang di Proses" || item.status === "Diproses"
                    ? "bg-[#FEF3C7] text-[#B45309]"
                    : "bg-[#E0F2FE] text-[#0369A1]";

                return (
                  <button
                    key={item.id}
                    onClick={() => router.push(item.href)}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3F0FA] border border-white transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                          item.kind === "surat"
                            ? "bg-white text-indigo-600"
                            : "bg-white text-pink-600"
                        }`}
                      >
                        {item.kind === "surat" ? (
                          <FileText className="w-4 h-4" />
                        ) : (
                          <MessageSquareWarning className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#1E1B4B] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{item.meta}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${badgeClass}`}
                    >
                      {item.status}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Transaksi Kas Terakhir (Matching "Best Selling Products" numbered badges) */}
        <div className="clay-card p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
              Transaksi Kas Terbaru
            </h3>
            <button
              onClick={() => router.push("/dashboard/kas")}
              className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#FAF7F2] border border-slate-200/70 text-slate-600 hover:text-indigo-600 shadow-xs"
            >
              Lihat Semua
            </button>
          </div>

          <div className="space-y-2.5">
            {recentKas.length === 0 ? (
              <p className="text-center py-8 text-xs text-slate-400 italic">
                Belum ada transaksi kas tercatat.
              </p>
            ) : (
              recentKas.slice(0, 4).map((k, idx) => {
                const rankBg =
                  idx === 0
                    ? "bg-[#FEF08A] text-[#A16207]"
                    : idx === 1
                    ? "bg-[#FED7AA] text-[#C2410C]"
                    : idx === 2
                    ? "bg-[#DDD6FE] text-[#6D28D9]"
                    : "bg-[#D1FAE5] text-[#047857]";

                return (
                  <button
                    key={k.id}
                    onClick={() => router.push("/dashboard/kas")}
                    className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3F0FA] border border-white transition-colors text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${rankBg}`}
                      >
                        {idx + 1}
                      </span>
                      <div className="w-9 h-9 rounded-2xl bg-white shadow-xs flex items-center justify-center shrink-0">
                        <Wallet
                          className={`w-4 h-4 ${
                            k.tipe === "pemasukan" ? "text-emerald-600" : "text-rose-500"
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#1E1B4B] truncate">
                          {k.keterangan}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {new Date(k.tanggal).toLocaleDateString("id-ID")}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-extrabold shrink-0 ${
                        k.tipe === "pemasukan" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {k.tipe === "pemasukan" ? "+" : "-"}Rp{" "}
                      {Number(k.jumlah || 0).toLocaleString("id-ID")}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* 7. BOTTOM LAVENDER CLAY PROMO BANNER (Matching "Festival Sale is Live!" in Image 1) */}
      <section className="rounded-3xl bg-gradient-to-r from-[#E9D5FF] via-[#E2D9FF] to-[#D4DCFF] border-2 border-white shadow-[0_12px_28px_-8px_rgba(124,58,237,0.22),inset_0_2px_4px_rgba(255,255,255,0.85)] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-white flex items-center justify-center shadow-[0_8px_16px_rgba(245,158,11,0.35),inset_0_2px_3px_rgba(255,255,255,0.5)] shrink-0">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
              Ada Keluhan atau Info Lingkungan?
            </h4>
            <p className="text-xs text-[#4C3F6E]">
              Kirim laporan atau aspirasi langsung ke Pengurus {identity.rt_name}.
            </p>
          </div>
        </div>
        <button
          onClick={() => router.push("/dashboard/laporan")}
          className="clay-btn-purple rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold text-white inline-flex items-center gap-2 shrink-0 hover:brightness-105 active:scale-95 transition-all w-full sm:w-auto justify-center"
        >
          <span>Buat Laporan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Detail Modal: Daftar Warga per Kelompok Usia / Golongan Darah */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-[#1E1B4B]/45 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative w-full max-w-lg bg-[#FFFDF9] border-2 border-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
          >
            <div className="clay-sidebar px-5 py-4 text-white flex justify-between items-center">
              <h3 className="text-base font-extrabold">{modalTitle}</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {selectedWarga.length === 0 ? (
                <p className="text-center py-10 text-slate-400 italic text-sm">
                  Tidak ada data warga dalam kategori ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedWarga.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF7F2] border border-white shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-extrabold">
                          {w.nama.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-[#1E1B4B]">{w.nama}</p>
                          <p className="text-[11px] text-slate-500 font-mono tracking-wider">
                            {maskNik(w.nik)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase">
                          {w.jenisKelamin === "Laki-laki" ? "L" : "P"}
                        </p>
                        <p className="text-xs font-extrabold text-indigo-600">
                          {getAge(w.tanggalLahir)} Thn
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3.5 bg-[#FAF7F2] border-t border-slate-100 text-center">
              <p className="text-[11px] text-slate-500 uppercase font-extrabold tracking-wider">
                Total: {selectedWarga.length} Warga
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
