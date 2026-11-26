"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, FileText, Wallet, Package, Clock, CheckCircle, X } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

interface Laporan {
  id: string;
  tanggal: string;
  pelapor: string;
  kategori: string;
  status: string;
}

interface SuratRequest {
  id: string;
  type: string;
  status: string;
  pemohon: string;
  userId: string;
  tanggal: string;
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
  recentKas: any[];
  recentInventaris: any[];
  recentLaporan: Laporan[];
  demographics: {
    totalKK: number;
    totalLaki: number;
    totalPerempuan: number;
    ageGroups: {
      balita: { m: number, f: number, t: number };
      anak: { m: number, f: number, t: number };
      remaja: { m: number, f: number, t: number };
      dewasa: { m: number, f: number, t: number };
      lansia: { m: number, f: number, t: number };
    };
    bloodGroups: Record<string, number>;
  };
  wargaList: any[];
  logoUrl?: string;
}

export default function DashboardView({ 
  userName, 
  userRole, 
  currentUserId, 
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
  const [suratRequests, setSuratRequests] = useState<SuratRequest[]>(initialSurats);
  const [recentLaporan, setRecentLaporan] = useState<Laporan[]>(initialLaporan);
  const isAdmin = userRole === "admin";
  
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [selectedWarga, setSelectedWarga] = useState<any[]>([]);

  const getAge = (birth: string) => {
    const now = new Date();
    const birthDate = new Date(birth);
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
    let filtered: any[] = [];
    wargaList.forEach(w => {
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
    const filtered = wargaList.filter(w => (w.golonganDarah || "TIDAK TAHU") === type);
    setSelectedWarga(filtered);
    setModalTitle(`Daftar Warga: Golongan Darah ${type}`);
    setModalOpen(true);
  };

  // Polling surat real-time
  useEffect(() => {
    const fetchSurat = async () => {
      try {
        const res = await fetch(`/api/surat?t=${Date.now()}`);
        if (res.ok) setSuratRequests(await res.json());
      } catch { }
    };
    const interval = setInterval(fetchSurat, 5000);
    return () => clearInterval(interval);
  }, []);

  // Polling laporan real-time
  useEffect(() => {
    const fetchLaporan = async () => {
      try {
        const res = await fetch(`/api/laporan?t=${Date.now()}`);
        if (res.ok) setRecentLaporan((await res.json()).slice(0, 5));
      } catch { }
    };
    const interval = setInterval(fetchLaporan, 8000);
    return () => clearInterval(interval);
  }, []);

  // Sync when props change
  useEffect(() => { setSuratRequests(initialSurats); }, [initialSurats]);
  useEffect(() => { setRecentLaporan(initialLaporan); }, [initialLaporan]);

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const isClientRt11 = typeof window !== "undefined" && (
    window.location.href.includes("11") ||
    window.location.hostname.includes("11") ||
    window.location.href.toLowerCase().includes("rt11")
  );
  const fallbackLogo = isClientRt11 ? "/images/logo-rt11.jpg" : "/images/logo-rt.png";

  const [greeting, setGreeting] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [logoUrl, setLogoUrl] = useState(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("app_logo_url");
      if (cached) {
        // If on RT 11 site and cached logo is old RT 04, purge stale cache
        if (isClientRt11 && (cached.includes("logo-rt.png") || cached.includes("logo.png"))) {
          return "/images/logo-rt11.jpg";
        }
        return cached;
      }
    }
    return initialLogoUrl || fallbackLogo;
  });

  useEffect(() => {
    if (initialLogoUrl) {
      let resolved = initialLogoUrl;
      if (isClientRt11 && (resolved.includes("logo-rt.png") || resolved.includes("logo.png"))) {
        resolved = "/images/logo-rt11.jpg";
      }
      setLogoUrl(resolved);
      try {
        localStorage.setItem("app_logo_url", resolved);
      } catch {}
    }
  }, [initialLogoUrl, isClientRt11]);

  useEffect(() => {
    const updateLogo = (newUrl: string) => {
      if (newUrl) {
        let resolved = newUrl;
        if (isClientRt11 && (resolved.includes("logo-rt.png") || resolved.includes("logo.png"))) {
          resolved = "/images/logo-rt11.jpg";
        }
        setLogoUrl(resolved);
        try {
          localStorage.setItem("app_logo_url", resolved);
        } catch {}
      }
    };

    const fetchLatestIdentity = async () => {
      try {
        const res = await fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data && data.logo_url) {
            updateLogo(data.logo_url);
          }
        }
      } catch {}
    };

    fetchLatestIdentity();

    const handleCustomChange = (e: any) => {
      if (e?.detail?.logo_url) {
        updateLogo(e.detail.logo_url);
      } else if (typeof e?.detail === "string") {
        updateLogo(e.detail);
      } else {
        fetchLatestIdentity();
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "app_logo_url" && e.newValue) {
        setLogoUrl(e.newValue);
      }
    };

    window.addEventListener("app_logo_changed", handleCustomChange);
    window.addEventListener("app_identity_changed", handleCustomChange);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", fetchLatestIdentity);

    // Polling setiap 3 detik agar setiap perubahan logo di sistem/database langsung diikuti
    const pollInterval = setInterval(fetchLatestIdentity, 3000);

    return () => {
      window.removeEventListener("app_logo_changed", handleCustomChange);
      window.removeEventListener("app_identity_changed", handleCustomChange);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", fetchLatestIdentity);
      clearInterval(pollInterval);
    };
  }, []);

  useEffect(() => {
    if (mounted) {
      const hour = new Date().getHours();
      setGreeting(hour < 12 ? "Selamat Pagi" : hour < 15 ? "Selamat Siang" : hour < 18 ? "Selamat Sore" : "Selamat Malam");
      setDateStr(new Date().toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" }));
    }
  }, [mounted]);

  // Note: Data is already filtered by server/API based on role
  const userSurats = suratRequests;
  const suratProses = userSurats.filter(s => s.status === "Sedang di Proses").length;
  const recentSurat = userSurats.slice(0, 5);


  if (!mounted) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
    </div>
  );

  const stats = [
    { label: "Total Warga", value: wargaCount.toString(), icon: Users, color: "from-blue-500 to-blue-600", sub: "Terdaftar" },
    { label: "Saldo Kas RT", value: `Rp ${saldoKas.toLocaleString("id-ID")}`, icon: Wallet, color: "from-green-500 to-emerald-600", sub: "Tersedia" },
    { label: "Permintaan Surat", value: suratProses.toString(), icon: FileText, color: "from-yellow-500 to-orange-500", sub: "Sedang Diproses" },
    { label: "Inventaris", value: inventarisCount.toString(), icon: Package, color: "from-purple-500 to-violet-600", sub: "Jenis Barang" },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 pb-10">
      {/* Greeting */}
      <GlassCard className="flex flex-col md:flex-row items-center gap-6">
        <div className="w-20 h-20 md:w-24 md:h-24 shrink-0 rounded-full overflow-hidden bg-slate-900/60 border-2 border-white/15 shadow-[0_0_30px_rgba(255,255,255,0.15)] flex items-center justify-center p-0.5">
          <img src={logoUrl} alt="Logo RT" className="w-full h-full object-cover rounded-full" />
        </div>
        <div className="text-center md:text-left">
          <h2 className="text-2xl font-bold">{greeting}, <span className="text-blue-300">{userName}</span>! 👋</h2>
          <p className="text-white/60 mt-1 text-sm">
            {dateStr}
          </p>
        </div>
      </GlassCard>

      {/* Demographic Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="md:col-span-2">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" /> Rekapitulasi Usia & Jenis Kelamin
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { key: "balita", label: "0-10 Thn", data: demographics.ageGroups.balita },
              { key: "anak", label: "11-20 Thn", data: demographics.ageGroups.anak },
              { key: "remaja", label: "21-30 Thn", data: demographics.ageGroups.remaja },
              { key: "dewasa", label: "31-50 Thn", data: demographics.ageGroups.dewasa },
              { key: "lansia", label: "> 50 Thn", data: demographics.ageGroups.lansia },
            ].map((group) => (
              <div 
                key={group.label} 
                onClick={() => showWargaByAge(group.key, group.label)}
                className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-3 cursor-pointer hover:bg-white/10 hover:border-blue-500/30 transition-all active:scale-95 group"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/40 group-hover:text-blue-300 transition-colors">{group.label}</p>
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <p className="text-xs text-blue-300">L: <span className="text-white font-bold">{group.data.m}</span></p>
                    <p className="text-xs text-pink-300">P: <span className="text-white font-bold">{group.data.f}</span></p>
                  </div>
                  <p className="text-2xl font-black text-white group-hover:text-blue-400 transition-colors">{group.data.t}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-3 gap-4 pt-6 border-t border-white/5">
             <div className="text-center">
                <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1">Total Laki-laki</p>
                <p className="text-xl font-black text-blue-400">{demographics.totalLaki}</p>
             </div>
             <div className="text-center">
                <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1">Total Perempuan</p>
                <p className="text-xl font-black text-pink-400">{demographics.totalPerempuan}</p>
             </div>
             <div className="text-center">
                <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1">Total KK</p>
                <p className="text-xl font-black text-white">{demographics.totalKK}</p>
             </div>
          </div>
        </GlassCard>

        <GlassCard>
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-red-400" /> Distribusi Golongan Darah
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {["A", "B", "AB", "O", "TIDAK TAHU"].map(type => (
              <div 
                key={type} 
                onClick={() => showWargaByBlood(type)}
                className="flex flex-col p-4 rounded-2xl bg-white/5 border border-white/5 cursor-pointer hover:bg-white/10 hover:border-red-500/30 transition-all active:scale-95 group"
              >
                <span className="text-xs font-bold text-white/40 group-hover:text-red-300 transition-colors">{type}</span>
                <span className="text-xl font-black group-hover:text-red-400 transition-colors">{demographics.bloodGroups[type] || 0}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Summary */}
        <GlassCard>
           <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
             <Wallet className="w-5 h-5 text-emerald-400" /> Laporan Keuangan Kas RT
           </h3>
           <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20">
                <p className="text-[10px] font-bold text-green-400 uppercase tracking-widest mb-1">Total Pemasukan</p>
                <p className="text-lg font-black text-white">Rp {totalPemasukan.toLocaleString("id-ID")}</p>
              </div>
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">Total Pengeluaran</p>
                <p className="text-lg font-black text-white">Rp {totalPengeluaran.toLocaleString("id-ID")}</p>
              </div>
           </div>
           
           <div className="space-y-3">
              <p className="text-xs font-bold text-white/30 uppercase tracking-widest mb-2">Transaksi Terakhir</p>
              {recentKas.length === 0 ? (
                <p className="text-center py-4 text-white/20 text-sm italic">Belum ada transaksi</p>
              ) : recentKas.map(k => (
                <div key={k.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-3">
                     <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${k.tipe === 'pemasukan' ? 'bg-green-500/20 text-green-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        {k.tipe === 'pemasukan' ? '+' : '-'}
                     </div>
                     <div>
                        <p className="text-sm font-bold">{k.keterangan}</p>
                        <p className="text-[10px] text-white/40">{new Date(k.tanggal).toLocaleDateString("id-ID")}</p>
                     </div>
                  </div>
                  <p className={`text-sm font-black ${k.tipe === 'pemasukan' ? 'text-green-400' : 'text-rose-400'}`}>
                    {k.tipe === 'pemasukan' ? '' : '-'} Rp {k.jumlah.toLocaleString("id-ID")}
                  </p>
                </div>
              ))}
           </div>
        </GlassCard>

        {/* Inventory Summary */}
        <GlassCard>
           <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
             <Package className="w-5 h-5 text-purple-400" /> Inventaris Barang RT
           </h3>
           <div className="p-4 rounded-2xl bg-white/5 border border-white/10 mb-6 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Total Barang Terdaftar</p>
                <p className="text-3xl font-black">{inventarisCount}</p>
              </div>
              <Package className="w-12 h-12 text-white/10" />
           </div>

           <div className="space-y-3">
              <p className="text-xs font-bold text-white/30 uppercase tracking-widest mb-2">Baru Saja Ditambahkan</p>
              {recentInventaris.length === 0 ? (
                <p className="text-center py-4 text-white/20 text-sm italic">Belum ada barang</p>
              ) : recentInventaris.map(i => (
                <div key={i.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-lg">📦</div>
                     <div>
                        <p className="text-sm font-bold">{i.namaBarang}</p>
                        <p className="text-[10px] text-white/40">{i.jumlah} {i.satuan} • {i.kondisi}</p>
                     </div>
                  </div>
                  <span className={`text-[9px] font-bold px-2 py-1 rounded-md uppercase ${i.status === 'Ada' ? 'bg-green-500/20 text-green-400' : 'bg-orange-500/20 text-orange-400'}`}>
                    {i.status}
                  </span>
                </div>
              ))}
           </div>
        </GlassCard>

        {/* Recent Surat */}
        <GlassCard>
          <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" /> Pengajuan Surat Terbaru
          </h3>
          {recentSurat.length === 0 ? (
            <p className="text-white/50 text-sm py-10 text-center">Belum ada pengajuan surat.</p>
          ) : (
            <div className="space-y-3">
              {recentSurat.map(s => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5">
                  <div>
                    <p className="text-sm font-medium">{s.pemohon}</p>
                    <p className="text-xs text-white/50">{s.type} • {s.tanggal}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] uppercase font-bold ${s.status === "Di Setujui" ? "bg-green-500/20 text-green-300" :
                    s.status === "Ditolak" ? "bg-rose-500/20 text-rose-300" :
                      "bg-yellow-500/20 text-yellow-300"
                    }`}>
                    {s.status === "Di Setujui" ? <CheckCircle className="w-3 h-3" /> : s.status === "Ditolak" ? <X className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Recent Laporan */}
        <GlassCard>
          <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-orange-400" /> Laporan Warga Terbaru
          </h3>
          {recentLaporan.length === 0 ? (
            <p className="text-white/50 text-sm py-10 text-center">Belum ada laporan warga.</p>
          ) : (
            <div className="space-y-3">
              {recentLaporan.map(l => (
                <div key={l.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5">
                  <div>
                    <p className="text-sm font-medium">{l.pelapor}</p>
                    <p className="text-xs text-white/50">
                      {l.kategori} • {(() => {
                        const d = new Date(l.tanggal);
                        return isNaN(d.getTime()) ? "Tanggal tidak valid" : d.toLocaleDateString("id-ID");
                      })()}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] uppercase font-bold ${l.status === "Selesai" ? "bg-green-500/20 text-green-300" :
                    l.status === "Diproses" ? "bg-blue-500/20 text-blue-300" : "bg-yellow-500/20 text-yellow-300"
                    }`}>
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Detail Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
          >
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
              <h3 className="text-lg font-bold">{modalTitle}</h3>
              <button onClick={() => setModalOpen(false)} className="p-2 rounded-xl hover:bg-white/10 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              {selectedWarga.length === 0 ? (
                <p className="text-center py-10 text-white/40 italic">Tidak ada data warga dalam kategori ini.</p>
              ) : (
                <div className="space-y-2">
                  {selectedWarga.map((w, i) => (
                    <div key={w.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold">
                          {w.nama.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-sm">{w.nama}</p>
                          <p className="text-[10px] text-white/40 font-mono tracking-wider">{maskNik(w.nik)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-white/30 uppercase">{w.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}</p>
                        <p className="text-xs font-bold text-blue-300">{getAge(w.tanggalLahir)} Thn</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="p-4 bg-white/5 border-t border-white/10 text-center">
              <p className="text-[10px] text-white/30 uppercase font-bold tracking-widest">Total: {selectedWarga.length} Warga</p>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
