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
  History,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { useIdentity } from "@/lib/useIdentity";
import type { AppIdentity } from "@/lib/identity-types";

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
  initialIdentity?: AppIdentity;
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
  initialIdentity,
}: Props) {
  const router = useRouter();
  const [polledSurats, setPolledSurats] = useState<SuratRequest[] | null>(null);
  const [polledLaporan, setPolledLaporan] = useState<Laporan[] | null>(null);
  const suratRequests = polledSurats ?? initialSurats;
  const recentLaporan = polledLaporan ?? initialLaporan;
  const isAdmin = userRole === "admin";
  const roleLabel =
    userRole === "admin"
      ? "Pengurus RT (Admin)"
      : userRole === "bendahara"
      ? "Bendahara RT"
      : userRole === "sekretaris"
      ? "Sekretaris RT"
      : "Warga";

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

  const identity = useIdentity({
    ...initialIdentity,
    logo_url: initialIdentity?.logo_url || initialLogoUrl || "/images/logo-rt.png",
  });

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

  // Image 2 style vibrant pill menu buttons (proportional, no truncation, finger-tappable on HP)
  const quickServices = useMemo(
    () => [
      {
        id: "warga",
        title: "Data Warga",
        href: "/dashboard/warga",
        icon: Users,
        pillBg: "bg-[#1E73BE]",
        iconColor: "text-[#1E73BE]",
        keywords: "warga penduduk kk nik",
      },
      {
        id: "iuran",
        title: "Iuran Warga",
        href: "/dashboard/iuran",
        icon: Receipt,
        pillBg: "bg-[#F59E0B]",
        iconColor: "text-[#F59E0B]",
        keywords: "iuran tagihan bulanan",
      },
      {
        id: "kas",
        title: "Kas RT",
        href: "/dashboard/kas",
        icon: Wallet,
        pillBg: "bg-[#10A37F]",
        iconColor: "text-[#10A37F]",
        keywords: "kas uang saldo transaksi",
      },
      {
        id: "surat",
        title: "Layanan Surat",
        href: "/dashboard/surat/dokumentasi",
        icon: FileText,
        pillBg: "bg-[#34A853]",
        iconColor: "text-[#34A853]",
        keywords: "surat domisili pengantar",
      },
      {
        id: "laporan",
        title: "Laporan RT",
        href: "/dashboard/laporan",
        icon: MessageSquareWarning,
        pillBg: "bg-[#F97316]",
        iconColor: "text-[#F97316]",
        keywords: "laporan aduan keluhan",
      },
      {
        id: "inventaris",
        title: "Inventaris",
        href: "/dashboard/inventaris",
        icon: Package,
        pillBg: "bg-[#84CC16]",
        iconColor: "text-[#65A30D]",
        keywords: "inventaris barang aset",
      },
      {
        id: "galeri",
        title: "Galeri Foto",
        href: "/dashboard/galeri",
        icon: ImageIcon,
        pillBg: "bg-[#2C3E50]",
        iconColor: "text-[#2C3E50]",
        keywords: "galeri foto kegiatan",
      },
      {
        id: "cctv",
        title: "CCTV Wilayah",
        href: "/dashboard/cctv",
        icon: Video,
        pillBg: "bg-[#0EA5E9]",
        iconColor: "text-[#0EA5E9]",
        keywords: "cctv kamera keamanan",
      },
      {
        id: "voting",
        title: "E-Voting RT",
        href: "/dashboard/voting",
        icon: Vote,
        pillBg: "bg-[#7C3AED]",
        iconColor: "text-[#7C3AED]",
        keywords: "voting pemilihan ketua",
      },
      {
        id: "darurat",
        title: "Pusat Darurat",
        href: "/dashboard/darurat",
        icon: Siren,
        pillBg: "bg-[#E11D48]",
        iconColor: "text-[#E11D48]",
        keywords: "darurat sos panic",
      },
      {
        id: "buat-surat",
        title: "Buat Surat",
        href: "/dashboard/surat/pengantar",
        icon: Send,
        pillBg: "bg-[#C21875]",
        iconColor: "text-[#C21875]",
        keywords: "buat ajukan surat cepat",
      },
      {
        id: "pengaturan",
        title: isAdmin ? "Pengaturan" : "Arsip Surat",
        href: isAdmin ? "/dashboard/pengaturan" : "/dashboard/surat/dokumentasi",
        icon: isAdmin ? Settings : UserCheck,
        pillBg: "bg-[#7E22CE]",
        iconColor: "text-[#7E22CE]",
        keywords: "pengaturan setting akun",
      },
      ...(isAdmin
        ? [
            {
              id: "log",
              title: "Log Aktivitas",
              href: "/dashboard/log",
              icon: History,
              pillBg: "bg-[#4338CA]",
              iconColor: "text-[#4338CA]",
              keywords: "log aktivitas login audit riwayat user",
            },
          ]
        : []),
    ],
    [isAdmin]
  );

  // Recent combined activity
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

  // Age chart bars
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

  // Donut chart slices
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
      {/* 1. TOP HEADER BAR */}
      <header className="relative z-30">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Hamburger (HP, 44x44 touch target) + Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-portal-menu"))}
              aria-label="Buka Menu"
              className="md:hidden w-11 h-11 rounded-full bg-[#1E73BE] text-white shadow-md flex items-center justify-center active:scale-95 transition-transform shrink-0 border-2 border-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] tracking-tight">
                Dashboard
              </h1>
            </div>
          </div>

          {/* Desktop Center Search Pill (Image 1 Recessed Cobalt-Blue Pill) */}
          <div className="hidden md:flex flex-1 max-w-md mx-4 relative">
            <div className="recessed-pill-input w-full min-h-[48px] pl-1.5 pr-4 py-1 flex items-center gap-3">
              <span className="recessed-input-badge">
                <Search className="w-4 h-4 stroke-[2.5]" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari warga, surat, kas, layanan..."
                className="w-full bg-transparent text-sm font-medium text-white placeholder:text-white/80 outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus Pencarian"
                  className="p-1 rounded-full bg-white/20 text-white hover:bg-white/30"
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
                className="relative w-11 h-11 rounded-full bg-white shadow-[0_6px_14px_rgba(30,27,75,0.08)] border border-white flex items-center justify-center text-[#6D5AE6] hover:scale-105 transition-transform"
              >
                <Bell className="w-5 h-5" />
                {notifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-[#FB7185] text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-[#FAF7F2] shadow-sm">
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
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600"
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
                className="w-11 h-11 rounded-full bg-gradient-to-b from-[#8B93FA] to-[#6366F1] border-2 border-white shadow-[0_6px_14px_rgba(99,102,241,0.3)] flex items-center justify-center text-white font-extrabold text-sm hover:scale-105 transition-transform"
              >
                {userName.charAt(0).toUpperCase()}
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-64 bg-white rounded-3xl shadow-2xl border border-slate-100 text-slate-900 overflow-hidden z-50"
                  >
                    <div className="p-4 border-b border-slate-100 bg-[#FAF7F2]">
                      <p className="text-sm font-extrabold text-[#1E1B4B] truncate">{userName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {identity.rt_name} {identity.rw_name} •{" "}
                        <span className="font-bold text-indigo-600 uppercase">
                          {roleLabel}
                        </span>
                      </p>
                    </div>
                    <div className="p-3 space-y-2">
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => {
                              setShowProfileMenu(false);
                              router.push("/dashboard/log");
                            }}
                            className="pill-btn w-full bg-[#4338CA] text-xs justify-start"
                          >
                            <span className="pill-icon-circle text-[#4338CA]">
                              <History className="w-4 h-4" />
                            </span>
                            <span>Log Aktivitas</span>
                          </button>
                          <button
                            onClick={() => {
                              setShowProfileMenu(false);
                              router.push("/dashboard/pengaturan");
                            }}
                            className="pill-btn w-full bg-[#7E22CE] text-xs justify-start"
                          >
                            <span className="pill-icon-circle text-[#7E22CE]">
                              <Settings className="w-4 h-4" />
                            </span>
                            <span>Pengaturan RT</span>
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => signOut({ callbackUrl: "/login" })}
                        className="pill-btn w-full bg-[#E11D48] text-xs justify-start"
                      >
                        <span className="pill-icon-circle text-[#E11D48]">
                          <LogOut className="w-4 h-4" />
                        </span>
                        <span>Keluar Akun</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile Full-Width Search Pill (Image 1 Recessed Cobalt-Blue Pill) */}
        <div className="md:hidden mt-3">
          <div className="recessed-pill-input w-full min-h-[48px] pl-1.5 pr-4 py-1 flex items-center gap-3">
            <span className="recessed-input-badge">
              <Search className="w-4 h-4 stroke-[2.5]" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari warga, surat, kas, layanan..."
              className="w-full bg-transparent text-sm font-medium text-white placeholder:text-white/80 outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Hapus Pencarian"
                className="p-1.5 rounded-full bg-white/20 text-white hover:bg-white/30"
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
                      className="w-full px-4 py-3 hover:bg-[#F5F2FF] flex items-center justify-between text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-9 h-9 rounded-full ${srv.pillBg} text-white flex items-center justify-center shadow-sm`}
                        >
                          <srv.icon className="w-4 h-4" />
                        </span>
                        <span className="text-sm font-bold text-[#1E1B4B]">{srv.title}</span>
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
                      className="w-full px-4 py-3 hover:bg-[#F5F2FF] flex items-center justify-between text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-full bg-[#34A853] text-white flex items-center justify-center shadow-sm">
                          <FileText className="w-4 h-4" />
                        </span>
                        <span className="text-sm font-bold text-[#1E1B4B]">{s.label}</span>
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
                      className="w-full px-4 py-3 hover:bg-[#F5F2FF] flex items-center justify-between text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                          {w.nama?.charAt(0)}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#1E1B4B]">{w.nama}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{maskNik(w.nik)}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-indigo-600">Data Warga</span>
                    </button>
                  ))}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. PINK-PEACH-LAVENDER HERO BANNER */}
      <section className="rounded-3xl bg-gradient-to-r from-[#FCE6F2] via-[#FDE2E7] to-[#EDE9FE] border-2 border-white shadow-[0_14px_30px_-10px_rgba(244,114,182,0.22),inset_0_2px_6px_rgba(255,255,255,0.9)] p-4 sm:p-6 overflow-hidden relative">
        <div className="flex flex-row items-center justify-between gap-3 sm:gap-6">
          <div className="flex-1 min-w-0 z-10">
            <span className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/85 text-[#7C3AED] mb-2 shadow-xs">
              {identity.rt_name} {identity.wilayah_name} • {identity.rw_name}
            </span>
            <h2 className="text-lg sm:text-[26px] font-extrabold text-[#1E1B4B] leading-snug">
              Kelola Warga &amp; <br className="hidden sm:inline" />
              Layanan {identity.rt_name} {identity.wilayah_name}
            </h2>
            <p className="text-xs sm:text-sm text-[#4C3F6E] mt-1.5 leading-relaxed max-w-md">
              {greeting}, <span className="font-bold">{userName}</span>! Ajukan surat, pantau kas, dan cek iuran warga dengan mudah.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => router.push("/dashboard/surat/pengantar")}
                className="pill-btn bg-[#7C3AED] text-xs sm:text-sm"
              >
                <span className="pill-icon-circle text-[#7C3AED]">
                  <Plus className="w-4 h-4 stroke-[2.8]" />
                </span>
                <span>Ajukan Surat</span>
              </button>
              <button
                onClick={() => router.push("/dashboard/kas")}
                className="pill-btn bg-[#1E73BE] text-xs sm:text-sm"
              >
                <span className="pill-icon-circle text-[#1E73BE]">
                  <Wallet className="w-4 h-4 stroke-[2.4]" />
                </span>
                <span>Lihat Kas</span>
              </button>
            </div>
          </div>

          {/* Custom 3D Clay Community Illustration */}
          <div className="w-24 h-24 sm:w-44 sm:h-40 shrink-0 relative flex items-center justify-center">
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
              <ellipse cx="110" cy="168" rx="82" ry="12" fill="rgba(109,40,217,0.12)" />
              <ellipse cx="182" cy="112" rx="14" ry="26" transform="rotate(14 182 112)" fill="url(#clayLeaf)" />
              <ellipse cx="166" cy="120" rx="11" ry="20" transform="rotate(-18 166 120)" fill="#34D399" />
              <rect x="160" y="136" width="34" height="26" rx="9" fill="#FDBA74" />
              <rect x="46" y="76" width="110" height="86" rx="22" fill="url(#clayWall)" stroke="#FFFFFF" strokeWidth="3" />
              <path d="M32 82 L101 28 L170 82 Z" fill="url(#clayRoof)" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
              <rect x="86" y="114" width="30" height="48" rx="12" fill="url(#clayCard)" />
              <circle cx="108" cy="138" r="3" fill="#FDE047" />
              <rect x="58" y="96" width="20" height="20" rx="6" fill="#BAE6FD" />
              <rect x="124" y="96" width="20" height="20" rx="6" fill="#BAE6FD" />
              <rect x="20" y="122" width="40" height="36" rx="10" fill="url(#clayBox)" stroke="#FFFFFF" strokeWidth="2.5" />
              <path d="M34 137 Q40 144 46 137" fill="none" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M34 42 L38 50 L46 54 L38 58 L34 66 L30 58 L22 54 L30 50 Z" fill="#FACC15" />
              <path d="M182 40 L185 46 L191 49 L185 52 L182 58 L179 52 L173 49 L179 46 Z" fill="#FACC15" />
              <circle cx="152" cy="36" r="5" fill="#A78BFA" />
            </svg>
          </div>
        </div>
      </section>

      {/* 3. 4 PASTEL 3D KPI STAT CARDS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          onClick={() => router.push("/dashboard/kas")}
          className="text-left rounded-3xl p-3.5 sm:p-4 bg-gradient-to-br from-[#E6F1FF] to-[#D9EAFF] border-2 border-white shadow-[0_10px_24px_-8px_rgba(37,99,235,0.18),inset_0_2px_4px_rgba(255,255,255,0.9)] hover:-translate-y-0.5 transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-b from-[#60A5FA] to-[#2563EB] text-white flex items-center justify-center shadow-[0_6px_14px_rgba(37,99,235,0.35),inset_0_2px_3px_rgba(255,255,255,0.45)] mb-2.5">
            <Wallet className="w-5 h-5" />
          </div>
          <p className="text-[11px] sm:text-xs font-semibold text-slate-600">Saldo Kas RT</p>
          <p className="text-base sm:text-xl font-extrabold text-[#1E1B4B] mt-0.5 break-words">
            Rp {saldoKas.toLocaleString("id-ID")}
          </p>
          <p className="text-[10px] sm:text-[11px] font-bold text-emerald-600 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 shrink-0" />
            <span>+Rp {totalPemasukan.toLocaleString("id-ID")}</span>
          </p>
        </button>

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
          <p className="text-[10px] sm:text-[11px] font-bold text-pink-600 mt-1">
            {suratProses} sedang diproses
          </p>
        </button>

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
          <p className="text-[10px] sm:text-[11px] font-bold text-amber-700 mt-1">
            {demographics.totalKK} Kepala Keluarga
          </p>
        </button>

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
          <p className="text-[10px] sm:text-[11px] font-bold text-emerald-700 mt-1">
            Jenis barang aset
          </p>
        </button>
      </section>

      {/* 4. MENU LAYANAN CEPAT — Image 2 Pill Buttons (2-col on HP, 3-col sm, 4-col lg: proportional & zero text clipping) */}
      <section className="clay-card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
            Menu Layanan Cepat
          </h3>
          <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
            {quickServices.length} Fitur {identity.app_title}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {quickServices.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => router.push(item.href)}
                className={`pill-btn w-full justify-start min-h-[46px] ${item.pillBg}`}
              >
                <span className={`pill-icon-circle ${item.iconColor}`}>
                  <Icon className="w-4 h-4 stroke-[2.4]" />
                </span>
                <span className="text-[12px] sm:text-[13px] font-bold text-white leading-tight text-left">
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. CHARTS ROW */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left: Colorful 3D Clay Bar Chart */}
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
            <span className="text-[11px] font-bold px-3.5 py-1.5 rounded-full bg-[#FAF7F2] border border-slate-200/70 text-slate-600 shadow-xs shrink-0">
              Ketuk Bar
            </span>
          </div>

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

        {/* Right: Multi-Color Pastel Donut Chart */}
        <div className="lg:col-span-5 clay-card p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
              Golongan Darah
            </h3>
            <div className="flex items-center gap-1.5 bg-[#FAF7F2] p-1 rounded-full border border-slate-200/70">
              <button
                onClick={() => setChartTab("donut")}
                className={`text-[11px] font-bold px-3 py-1.5 rounded-full transition-colors ${
                  chartTab === "donut"
                    ? "bg-[#7C3AED] text-white shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Donut
              </button>
              <button
                onClick={() => setChartTab("grid")}
                className={`text-[11px] font-bold px-3 py-1.5 rounded-full transition-colors ${
                  chartTab === "grid"
                    ? "bg-[#7C3AED] text-white shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Grid
              </button>
            </div>
          </div>

          {chartTab === "donut" ? (
            <div className="flex items-center justify-between gap-4 my-auto py-1">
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

              <div className="flex-1 space-y-1.5 min-w-0">
                {donutSegments.segments.map((seg) => (
                  <button
                    key={seg.key}
                    onClick={() => showWargaByBlood(seg.key)}
                    className="w-full flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl hover:bg-[#FAF7F2] transition-colors"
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
                    <span className="font-extrabold text-[#1E1B4B] ml-2 shrink-0">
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
                  className="p-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3F0FA] border border-white shadow-xs text-left flex items-center justify-between transition-all active:scale-95 min-h-[54px]"
                >
                  <div>
                    <p className="text-[11px] font-bold text-slate-500">{seg.label}</p>
                    <p className="text-lg font-extrabold text-[#1E1B4B]">{seg.value}</p>
                  </div>
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. BOTTOM LISTS ROW */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Left: Recent Surat & Laporan */}
        <div className="clay-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
              Pengajuan &amp; Laporan
            </h3>
            <button
              onClick={() => router.push("/dashboard/surat/dokumentasi")}
              className="pill-btn bg-[#1E73BE] min-h-[38px] text-[11px] pl-1 pr-3.5 py-1 shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-white text-[#1E73BE] flex items-center justify-center shrink-0">
                <ChevronRight className="w-3.5 h-3.5 stroke-[2.6]" />
              </span>
              <span>Lihat Semua</span>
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
                    className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3F0FA] border border-white transition-colors text-left"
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

        {/* Right: Transaksi Kas Terakhir */}
        <div className="clay-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E1B4B]">
              Transaksi Kas Terbaru
            </h3>
            <button
              onClick={() => router.push("/dashboard/kas")}
              className="pill-btn bg-[#10A37F] min-h-[38px] text-[11px] pl-1 pr-3.5 py-1 shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-white text-[#10A37F] flex items-center justify-center shrink-0">
                <ChevronRight className="w-3.5 h-3.5 stroke-[2.6]" />
              </span>
              <span>Lihat Semua</span>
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
                    className="w-full flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3F0FA] border border-white transition-colors text-left"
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

      {/* 7. BOTTOM LAVENDER CLAY PROMO BANNER */}
      <section className="rounded-3xl bg-gradient-to-r from-[#E9D5FF] via-[#E2D9FF] to-[#D4DCFF] border-2 border-white shadow-[0_12px_28px_-8px_rgba(124,58,237,0.22),inset_0_2px_4px_rgba(255,255,255,0.85)] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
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
          className="pill-btn bg-[#F97316] text-xs sm:text-sm w-full sm:w-auto justify-center"
        >
          <span className="pill-icon-circle text-[#F97316]">
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </span>
          <span>Buat Laporan</span>
        </button>
      </section>

      {/* Detail Modal: Daftar Warga */}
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
                className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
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
