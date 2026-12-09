"use client";

import { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  FileText,
  Wallet,
  Package,
  Clock,
  X,
  Menu,
  Bell,
  Search,
  ChevronRight,
  Receipt,
  MessageSquareWarning,
  Image as ImageIcon,
  Video,
  Vote,
  Siren,
  Send,
  Settings,
  UserCheck,
  MapPin,
  TrendingUp,
  TrendingDown,
  Droplets,
  LogOut,
  ShieldCheck,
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

interface QuickAccessItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: React.ElementType;
  cardBg: string;
  cardBorder: string;
  iconBg: string;
  badge?: string;
  keywords: string;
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

function getDateParts(dateInput?: string) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(d.getTime())) {
    return { month: "DES", day: "--", weekday: "---" };
  }
  const months = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGT", "SEP", "OKT", "NOV", "DES"];
  const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  return {
    month: months[d.getMonth()],
    day: String(d.getDate()).padStart(2, "0"),
    weekday: days[d.getDay()],
  };
}

export default function DashboardView({
  userName,
  userRole,
  wargaCount,
  suratRequests: initialSurats,
  saldoKas,
  totalPemasukan,
  totalPengeluaran,
  inventarisCount,
  recentKas,
  recentInventaris,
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

  const dateStr = mounted
    ? new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  const [searchQuery, setSearchQuery] = useState("");
  const [showAllModal, setShowAllModal] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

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

  // 12 Pastel Quick Access Cards matching the exact reference UI 3x4 grid
  const quickAccessItems: QuickAccessItem[] = useMemo(
    () => [
      {
        id: "warga",
        title: "Data Warga",
        subtitle: `${wargaCount} warga • ${demographics.totalKK} KK`,
        href: "/dashboard/warga",
        icon: Users,
        cardBg: "bg-[#F4F0FF] hover:bg-[#EDE6FF]",
        cardBorder: "border-[#E5DCFF]",
        iconBg: "bg-[#5B21B6]",
        keywords: "warga penduduk kk nik keluarga biodata",
      },
      {
        id: "iuran",
        title: "Iuran Warga",
        subtitle: "Tagihan bulanan",
        href: "/dashboard/iuran",
        icon: Receipt,
        cardBg: "bg-[#FFF4EB] hover:bg-[#FFEBDC]",
        cardBorder: "border-[#FFE2CC]",
        iconBg: "bg-[#EA580C]",
        keywords: "iuran bayar bulanan tagihan warga",
      },
      {
        id: "kas",
        title: "Kas RT",
        subtitle: `Rp ${saldoKas.toLocaleString("id-ID")}`,
        href: "/dashboard/kas",
        icon: Wallet,
        cardBg: "bg-[#EDF5FF] hover:bg-[#E1EEFF]",
        cardBorder: "border-[#D5E6FF]",
        iconBg: "bg-[#2563EB]",
        keywords: "kas uang keuangan pemasukan pengeluaran saldo",
      },
      {
        id: "surat",
        title: "Layanan Surat",
        subtitle: "Pengantar & izin",
        href: "/dashboard/surat/dokumentasi",
        icon: FileText,
        cardBg: "bg-[#ECFDF5] hover:bg-[#DDFBE9]",
        cardBorder: "border-[#CCF7DF]",
        iconBg: "bg-[#059669]",
        badge: suratProses > 0 ? `${suratProses}` : undefined,
        keywords: "surat domisili pengantar nikah usaha sktm",
      },
      {
        id: "laporan",
        title: "Laporan",
        subtitle: "Aduan & aspirasi",
        href: "/dashboard/laporan",
        icon: MessageSquareWarning,
        cardBg: "bg-[#FFF0F5] hover:bg-[#FFE3ED]",
        cardBorder: "border-[#FFD6E5]",
        iconBg: "bg-[#EC4899]",
        keywords: "laporan aduan keluhan aspirasi warga",
      },
      {
        id: "inventaris",
        title: "Inventaris",
        subtitle: `${inventarisCount} barang aset`,
        href: "/dashboard/inventaris",
        icon: Package,
        cardBg: "bg-[#FEFCE8] hover:bg-[#FEF8D1]",
        cardBorder: "border-[#FEF0B8]",
        iconBg: "bg-[#EAB308]",
        keywords: "inventaris barang aset peralatan tenda kursi",
      },
      {
        id: "galeri",
        title: "Galeri Foto",
        subtitle: "Album kegiatan",
        href: "/dashboard/galeri",
        icon: ImageIcon,
        cardBg: "bg-[#EFF6FF] hover:bg-[#E2EEFF]",
        cardBorder: "border-[#D6E6FF]",
        iconBg: "bg-[#2563EB]",
        keywords: "galeri foto dokumentasi album kegiatan",
      },
      {
        id: "cctv",
        title: "CCTV Wilayah",
        subtitle: "Pantau keamanan",
        href: "/dashboard/cctv",
        icon: Video,
        cardBg: "bg-[#ECFEFF] hover:bg-[#DCFAFC]",
        cardBorder: "border-[#C7F5F9]",
        iconBg: "bg-[#0D9488]",
        keywords: "cctv kamera keamanan pantau pos satpam",
      },
      {
        id: "voting",
        title: "E-Voting RT",
        subtitle: "Pemilihan ketua",
        href: "/dashboard/voting",
        icon: Vote,
        cardBg: "bg-[#F5F0FF] hover:bg-[#ECE3FF]",
        cardBorder: "border-[#E3D5FF]",
        iconBg: "bg-[#6D28D9]",
        badge: "BARU",
        keywords: "voting pemilihan ketua rt paslon pemilu",
      },
      {
        id: "darurat",
        title: "Pusat Darurat",
        subtitle: "Sinyal SOS & siaga",
        href: "/dashboard/darurat",
        icon: Siren,
        cardBg: "bg-[#FFF3EE] hover:bg-[#FFE6DC]",
        cardBorder: "border-[#FFD9C9]",
        iconBg: "bg-[#F97316]",
        keywords: "darurat panic sos kebakaran medis keamanan",
      },
      {
        id: "ajukan-surat",
        title: "Buat Surat",
        subtitle: "Ajukan cepat",
        href: "/dashboard/surat/pengantar",
        icon: Send,
        cardBg: "bg-[#F0FDF4] hover:bg-[#E2FCEB]",
        cardBorder: "border-[#D2F8DF]",
        iconBg: "bg-[#16A34A]",
        keywords: "buat ajukan surat pengantar cepat",
      },
      {
        id: "pengaturan",
        title: isAdmin ? "Pengaturan" : "Info & Surat",
        subtitle: isAdmin ? "Identitas & akun" : "Arsip & status",
        href: isAdmin ? "/dashboard/pengaturan" : "/dashboard/surat/dokumentasi",
        icon: isAdmin ? Settings : UserCheck,
        cardBg: "bg-[#EEF4FF] hover:bg-[#E2ECFF]",
        cardBorder: "border-[#D6E3FF]",
        iconBg: "bg-[#3B82F6]",
        keywords: "pengaturan setting akun whatsapp logo profil",
      },
    ],
    [wargaCount, demographics.totalKK, saldoKas, suratProses, inventarisCount, isAdmin]
  );

  // Unified recent activities for the "Upcoming Events" style white card
  const activityFeed = useMemo(() => {
    const surats = suratRequests.slice(0, 4).map((s) => ({
      id: `surat-${s.id}`,
      title: `Surat ${s.type}`,
      subtitle: s.pemohon,
      date: s.createdAt || s.tanggal,
      displayDate: s.tanggal || "Terbaru",
      category: "Layanan Surat",
      status: s.status,
      href: "/dashboard/surat/dokumentasi",
      tone: "indigo" as const,
    }));

    const laporans = recentLaporan.slice(0, 4).map((l) => ({
      id: `laporan-${l.id}`,
      title: `Laporan: ${l.kategori}`,
      subtitle: l.pelapor,
      date: l.tanggal,
      displayDate: (() => {
        const d = new Date(l.tanggal);
        return isNaN(d.getTime()) ? "Terbaru" : d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
      })(),
      category: "Laporan Warga",
      status: l.status,
      href: "/dashboard/laporan",
      tone: "amber" as const,
    }));

    return [...surats, ...laporans].slice(0, 4);
  }, [suratRequests, recentLaporan]);

  // Search results filter
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { services: [], warga: [], surat: [] };
    return {
      services: quickAccessItems.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.includes(q)
      ),
      warga: wargaList
        .filter((w) => w.nama?.toLowerCase().includes(q) || w.nik?.includes(q))
        .slice(0, 4),
      surat: SURAT_SHORTCUTS.filter((s) => s.label.toLowerCase().includes(q)),
    };
  }, [searchQuery, quickAccessItems, wargaList]);

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto space-y-6 pb-8"
    >
      {/* 1. HERO HEADER BANNER (Matching Reference Student Portal Header) */}
      <section className="portal-hero-gradient rounded-b-[28px] md:rounded-3xl px-4 pt-4 pb-6 sm:px-7 sm:pt-6 sm:pb-7 text-white shadow-lg shadow-indigo-900/15 relative">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between relative z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-portal-menu"))}
              aria-label="Buka Menu"
              className="md:hidden p-2 -ml-1 rounded-xl hover:bg-white/15 active:scale-95 transition-all"
            >
              <Menu className="w-6 h-6 text-white" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                {identity.app_title} Portal
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            {/* Notification Bell with Red Counter Badge */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifMenu((prev) => !prev);
                  setShowProfileMenu(false);
                }}
                aria-label="Notifikasi"
                className="relative p-2 rounded-full hover:bg-white/15 transition-colors"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                {notifCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-indigo-600 shadow-sm">
                    {notifCount > 9 ? "9+" : notifCount}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              <AnimatePresence>
                {showNotifMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 text-slate-900 overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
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
                            className="w-full text-left px-4 py-3 hover:bg-indigo-50/60 transition-colors flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {item.subtitle} • {item.displayDate}
                              </p>
                            </div>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 shrink-0">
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

            {/* User Avatar Circle */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu((prev) => !prev);
                  setShowNotifMenu(false);
                }}
                aria-label="Profil Pengguna"
                className="w-10 h-10 rounded-full border-2 border-white/85 overflow-hidden bg-white/20 shadow-md flex items-center justify-center hover:scale-105 transition-transform"
              >
                <img
                  src={identity.logo_url}
                  alt={userName}
                  className="w-full h-full object-cover"
                />
              </button>

              {/* Profile Popover */}
              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-2xl border border-slate-100 text-slate-900 overflow-hidden z-50"
                  >
                    <div className="p-4 border-b border-slate-100 bg-slate-50/70">
                      <p className="text-sm font-bold text-slate-900 truncate">{userName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {identity.rt_name} {identity.rw_name} •{" "}
                        <span className="font-semibold text-indigo-600 uppercase">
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
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                        >
                          <Settings className="w-4 h-4" /> Pengaturan RT
                        </button>
                      )}
                      <button
                        onClick={() => signOut({ callbackUrl: "/login" })}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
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

        {/* Greeting Block */}
        <div className="mt-4 sm:mt-5 relative z-10">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Halo, {userName || "Warga"} 👋
          </h2>
          <p className="text-xs sm:text-sm text-white/85 mt-1 font-medium">
            {greeting}! {dateStr ? `• ${dateStr}` : `Semoga harimu menyenangkan di ${identity.rt_name}!`}
          </p>
        </div>

        {/* Floating White Search Bar */}
        <div className="mt-5 relative z-20">
          <div className="bg-white rounded-2xl shadow-lg shadow-indigo-950/15 px-4 py-3 flex items-center gap-3">
            <Search className="w-5 h-5 text-indigo-600 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari layanan, surat, atau nama warga..."
              className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Hapus Pencarian"
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Live Search Dropdown */}
          <AnimatePresence>
            {searchQuery.trim().length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 text-slate-900 overflow-hidden divide-y divide-slate-100"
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
                        className="w-full px-4 py-2.5 hover:bg-indigo-50/70 flex items-center justify-between text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 rounded-full ${srv.iconBg} text-white flex items-center justify-center`}>
                            <srv.icon className="w-4 h-4" />
                          </span>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{srv.title}</p>
                            <p className="text-[11px] text-slate-500">{srv.subtitle}</p>
                          </div>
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
                        className="w-full px-4 py-2.5 hover:bg-indigo-50/70 flex items-center justify-between text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                            <FileText className="w-4 h-4" />
                          </span>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{s.label}</p>
                            <p className="text-[11px] text-slate-500">Formulir Layanan Surat</p>
                          </div>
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
                        className="w-full px-4 py-2.5 hover:bg-indigo-50/70 flex items-center justify-between text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                            {w.nama?.charAt(0)}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{w.nama}</p>
                            <p className="text-[11px] text-slate-500 font-mono">{maskNik(w.nik)}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-indigo-600">Data Warga</span>
                      </button>
                    ))}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="px-4 md:px-0 space-y-6">
        {/* 2. QUICK ACCESS (3-Column Pastel Bento Grid) */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Akses Cepat
            </h3>
            <button
              onClick={() => setShowAllModal(true)}
              className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              Lihat Semua
            </button>
          </div>

          <div className="grid grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {quickAccessItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => router.push(item.href)}
                  className={`relative text-left rounded-2xl p-3 sm:p-4 border transition-all duration-200 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between min-h-[108px] sm:min-h-[124px] ${item.cardBg} ${item.cardBorder}`}
                >
                  {/* Top Row: Vibrant Circular Icon + Optional Badge */}
                  <div className="flex items-start justify-between gap-1 mb-2.5">
                    <div
                      className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full ${item.iconBg} text-white flex items-center justify-center shadow-sm shrink-0`}
                    >
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] sm:text-[10px] font-extrabold tracking-wide shadow-xs">
                        {item.badge}
                      </span>
                    )}
                  </div>

                  {/* Bottom Row: Title, Subtitle & Chevron */}
                  <div className="min-w-0">
                    <p className="text-[12px] sm:text-sm font-bold text-slate-900 leading-tight truncate">
                      {item.title}
                    </p>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                        {item.subtitle}
                      </p>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 3. AKTIVITAS & LAYANAN TERKINI (Matching "Upcoming Events" White Card Style) */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Aktivitas &amp; Layanan Terkini
            </h3>
            <button
              onClick={() => router.push("/dashboard/surat/dokumentasi")}
              className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              Lihat Riwayat
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] overflow-hidden">
            {activityFeed.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Belum ada pengajuan surat atau laporan warga terbaru.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activityFeed.map((item, idx) => {
                  const dp = getDateParts(item.date);
                  const isAmber = item.tone === "amber" || idx % 2 === 1;
                  const statusTone =
                    item.status === "Di Setujui" || item.status === "Selesai"
                      ? "bg-emerald-50 text-emerald-700"
                      : item.status === "Ditolak"
                      ? "bg-rose-50 text-rose-700"
                      : isAmber
                      ? "bg-amber-50 text-amber-700"
                      : "bg-indigo-50 text-indigo-700";

                  return (
                    <button
                      key={item.id}
                      onClick={() => router.push(item.href)}
                      className="w-full text-left p-3.5 sm:p-4 hover:bg-slate-50/80 transition-colors flex items-center gap-3.5"
                    >
                      {/* Date Badge Box */}
                      <div
                        className={`w-12 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 ${
                          isAmber
                            ? "bg-[#FFF3E6] text-[#EA580C]"
                            : "bg-[#EEF2FF] text-[#4F46E5]"
                        }`}
                      >
                        <span className="text-[9px] font-bold uppercase tracking-wider leading-none">
                          {dp.month}
                        </span>
                        <span className="text-lg font-extrabold leading-tight mt-0.5">
                          {dp.day}
                        </span>
                        <span className="text-[10px] font-medium opacity-80 leading-none">
                          {dp.weekday}
                        </span>
                      </div>

                      {/* Event / Activity Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {item.title}
                          </p>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${statusTone}`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div className="mt-1 space-y-0.5">
                          <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.displayDate}</span>
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              {item.subtitle} • {item.category}
                            </span>
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Footer Link */}
            <div className="border-t border-slate-100 bg-slate-50/40">
              <button
                onClick={() => router.push("/dashboard/surat/dokumentasi")}
                className="w-full py-3 text-center text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50/50 transition-colors"
              >
                Lihat Semua Aktivitas &amp; Surat
              </button>
            </div>
          </div>
        </section>

        {/* 4. RINGKASAN KEUANGAN & INVENTARIS RT */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Kas RT Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </span>
                Ringkasan Kas RT
              </h3>
              <button
                onClick={() => router.push("/dashboard/kas")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Kelola Kas →
              </button>
            </div>

            {/* Saldo Highlight */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  Saldo Kas Tersedia
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                  Rp {saldoKas.toLocaleString("id-ID")}
                </p>
              </div>
              <ShieldCheck className="w-9 h-9 text-indigo-400/70" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Pemasukan
                </p>
                <p className="text-sm sm:text-base font-extrabold text-slate-900 mt-1">
                  Rp {totalPemasukan.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                <p className="text-[10px] font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
                  <TrendingDown className="w-3 h-3" /> Pengeluaran
                </p>
                <p className="text-sm sm:text-base font-extrabold text-slate-900 mt-1">
                  Rp {totalPengeluaran.toLocaleString("id-ID")}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Transaksi Terakhir
              </p>
              {recentKas.length === 0 ? (
                <p className="text-center py-4 text-slate-400 text-xs italic">
                  Belum ada transaksi tercatat
                </p>
              ) : (
                recentKas.slice(0, 4).map((k) => (
                  <div
                    key={k.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          k.tipe === "pemasukan"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {k.tipe === "pemasukan" ? "+" : "-"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {k.keterangan}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(k.tanggal).toLocaleDateString("id-ID")}
                        </p>
                      </div>
                    </div>
                    <p
                      className={`text-xs sm:text-sm font-extrabold shrink-0 ${
                        k.tipe === "pemasukan" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {k.tipe === "pemasukan" ? "+" : "-"}Rp{" "}
                      {Number(k.jumlah || 0).toLocaleString("id-ID")}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Inventaris RT Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </span>
                Inventaris &amp; Aset RT
              </h3>
              <button
                onClick={() => router.push("/dashboard/inventaris")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Lihat Semua →
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100 mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  Total Barang Terdaftar
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {inventarisCount} Jenis Barang
                </p>
              </div>
              <Package className="w-9 h-9 text-amber-400" />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Daftar Aset Terbaru
              </p>
              {recentInventaris.length === 0 ? (
                <p className="text-center py-4 text-slate-400 text-xs italic">
                  Belum ada data inventaris
                </p>
              ) : (
                recentInventaris.slice(0, 4).map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {i.nama || i.namaBarang || "Barang Inventaris"}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Jumlah: {i.jumlah} {i.satuan || "unit"}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                      {i.status || "Tersedia"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* 5. DEMOGRAFI WARGA & GOLONGAN DARAH (Interactive Pastel Tiles) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </span>
                Demografi Usia &amp; Jenis Kelamin
              </h3>
              <span className="text-[11px] font-medium text-slate-400">
                Ketuk kartu untuk detail
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
              {[
                { key: "balita", label: "0-10 Thn", data: demographics.ageGroups.balita, bg: "bg-[#F4F0FF] border-[#E5DCFF]", accent: "text-[#6D28D9]" },
                { key: "anak", label: "11-20 Thn", data: demographics.ageGroups.anak, bg: "bg-[#EDF5FF] border-[#D5E6FF]", accent: "text-[#2563EB]" },
                { key: "remaja", label: "21-30 Thn", data: demographics.ageGroups.remaja, bg: "bg-[#ECFDF5] border-[#CCF7DF]", accent: "text-[#059669]" },
                { key: "dewasa", label: "31-50 Thn", data: demographics.ageGroups.dewasa, bg: "bg-[#FFF4EB] border-[#FFE2CC]", accent: "text-[#EA580C]" },
                { key: "lansia", label: "> 50 Thn", data: demographics.ageGroups.lansia, bg: "bg-[#FFF0F5] border-[#FFD6E5]", accent: "text-[#DB2777]" },
              ].map((group) => (
                <button
                  key={group.label}
                  onClick={() => showWargaByAge(group.key, group.label)}
                  className={`p-3.5 rounded-2xl border text-left transition-all hover:shadow-sm active:scale-95 ${group.bg}`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {group.label}
                  </p>
                  <div className="flex justify-between items-end mt-2.5">
                    <div className="space-y-0.5 text-[11px]">
                      <p className="text-blue-600 font-semibold">
                        L: <span className="text-slate-900 font-bold">{group.data.m}</span>
                      </p>
                      <p className="text-pink-600 font-semibold">
                        P: <span className="text-slate-900 font-bold">{group.data.f}</span>
                      </p>
                    </div>
                    <p className={`text-2xl font-extrabold ${group.accent}`}>
                      {group.data.t}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 rounded-xl bg-blue-50/70">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Laki-laki
                </p>
                <p className="text-lg sm:text-xl font-extrabold text-blue-600 mt-0.5">
                  {demographics.totalLaki}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-pink-50/70">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Perempuan
                </p>
                <p className="text-lg sm:text-xl font-extrabold text-pink-600 mt-0.5">
                  {demographics.totalPerempuan}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-indigo-50/70">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Total KK
                </p>
                <p className="text-lg sm:text-xl font-extrabold text-indigo-700 mt-0.5">
                  {demographics.totalKK}
                </p>
              </div>
            </div>
          </div>

          {/* Golongan Darah Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] p-4 sm:p-5">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2 mb-4">
              <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                <Droplets className="w-4 h-4" />
              </span>
              Golongan Darah
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {["A", "B", "AB", "O", "TIDAK TAHU"].map((type) => (
                <button
                  key={type}
                  onClick={() => showWargaByBlood(type)}
                  className="flex flex-col p-3.5 rounded-2xl bg-rose-50/60 hover:bg-rose-50 border border-rose-100 text-left transition-all active:scale-95"
                >
                  <span className="text-[11px] font-bold text-slate-500">{type}</span>
                  <span className="text-xl font-extrabold text-rose-600 mt-0.5">
                    {demographics.bloodGroups[type] || 0}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Modal: Semua Layanan (Triggered by "Lihat Semua" Quick Access) */}
      <AnimatePresence>
        {showAllModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={() => setShowAllModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[85vh] flex flex-col"
            >
              <div className="portal-hero-gradient px-5 py-4 text-white flex items-center justify-between">
                <div className="relative z-10">
                  <h3 className="font-bold text-base">Semua Layanan Smart RT</h3>
                  <p className="text-xs text-white/80">
                    Pilih layanan warga atau pengajuan surat
                  </p>
                </div>
                <button
                  onClick={() => setShowAllModal(false)}
                  className="relative z-10 p-1.5 rounded-full hover:bg-white/20 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Modul Utama
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {quickAccessItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setShowAllModal(false);
                          router.push(item.href);
                        }}
                        className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 ${item.cardBg} ${item.cardBorder}`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full ${item.iconBg} text-white flex items-center justify-center shrink-0`}
                        >
                          <item.icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {item.title}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Formulir Layanan Surat
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SURAT_SHORTCUTS.map((s) => (
                      <button
                        key={s.href}
                        onClick={() => {
                          setShowAllModal(false);
                          router.push(s.href);
                        }}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/70 text-left flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
                      >
                        <span>{s.label}</span>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail Modal: Daftar Warga per Kelompok Usia / Golongan Darah */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative w-full max-w-lg bg-white border border-slate-100 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
          >
            <div className="portal-hero-gradient px-5 py-4 text-white flex justify-between items-center">
              <h3 className="text-base font-bold relative z-10">{modalTitle}</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="relative z-10 p-1.5 rounded-full hover:bg-white/20 transition-colors"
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
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-indigo-50/40 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
                          {w.nama.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-slate-900">{w.nama}</p>
                          <p className="text-[11px] text-slate-500 font-mono tracking-wider">
                            {maskNik(w.nik)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase">
                          {w.jenisKelamin === "Laki-laki" ? "L" : "P"}
                        </p>
                        <p className="text-xs font-bold text-indigo-600">
                          {getAge(w.tanggalLahir)} Thn
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3.5 bg-slate-50 border-t border-slate-100 text-center">
              <p className="text-[11px] text-slate-500 uppercase font-bold tracking-wider">
                Total: {selectedWarga.length} Warga
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
