"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, Clock, CheckCircle, Eye, Search, Filter, X, Trash2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import SuratDetailModal from "./SuratDetailModal";

interface SuratRequest { id: string; noSurat: string; type: string; status: string; pemohon: string; userId: string; tanggal: string; waktu: string; formData: Record<string, string>; }

export default function DokumentasiView({ initialSurats, userRole, userName, currentUserId }: { initialSurats: SuratRequest[]; userRole: string; userName: string; currentUserId: string }) {
  const [surats, setSurats] = useState<SuratRequest[]>(initialSurats);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SuratRequest | null>(null);
  const [activeTab, setActiveTab] = useState<"semua" | "proses" | "selesai" | "ditolak">("semua");
  const [loading, setLoading] = useState(false);

  // Polling for real-time updates
  useEffect(() => {
    const fetchSurat = async () => {
      try {
        const res = await fetch(`/api/surat?t=${Date.now()}`);
        if (res.ok) {
          const data = await res.json();
          const parsed = data.map((s: any) => {
            let formData = {};
            try {
              formData = typeof s.formData === "string" ? JSON.parse(s.formData) : s.formData;
            } catch (e) {}
            return { ...s, formData };
          });
          setSurats(parsed);
        }
      } catch (e) {
        console.error("Polling error", e);
      }
    };

    const interval = setInterval(fetchSurat, 10000); // Polling every 10s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { setSurats(initialSurats); }, [initialSurats]);
  const isAdmin = userRole === "admin";

  const handleApprove = async (id: string, noSurat: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/surat/${id}`, { 
        method: "PUT", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ status: "Di Setujui", noSurat }) 
      });
      const updated = await res.json();
      let parsedFormData = {};
      try {
        parsedFormData = typeof updated.formData === "string" ? JSON.parse(updated.formData) : updated.formData;
      } catch (e) {}
      const updatedSurat = { ...updated, formData: parsedFormData };
      setSurats(surats.map(s => s.id === id ? updatedSurat : s));
      setSelected(updatedSurat);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus data pengajuan ini?")) return;
    setLoading(true);
    try {
      await fetch(`/api/surat/${id}`, { method: "DELETE" });
      setSurats(surats.filter(s => s.id !== id));
    } finally {
      setLoading(false);
    }
  };

  const filtered = surats.filter(s => {
    const q = search.toLowerCase();
    const matchesSearch = s.pemohon.toLowerCase().includes(q) || 
                         s.type.toLowerCase().includes(q) || 
                         (s.noSurat && s.noSurat.toLowerCase().includes(q));
    
    if (activeTab === "proses") return matchesSearch && s.status === "Sedang di Proses";
    if (activeTab === "selesai") return matchesSearch && s.status === "Di Setujui";
    if (activeTab === "ditolak") return matchesSearch && s.status === "Ditolak";
    return matchesSearch;
  });

  // If warga, only show their own
  const visible = isAdmin ? filtered : filtered.filter(s => {
    if (currentUserId && s.userId === currentUserId) return true;
    if (userName && s.pemohon.toLowerCase() === userName.toLowerCase()) return true;
    if (s.userId === "unknown" && s.pemohon === userName) return true;
    return false;
  });

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><FileText className="w-6 h-6 text-blue-400" /> Dokumentasi Surat</h2>
          <p className="text-white/60 text-sm mt-1">Kelola dan pantau seluruh pengajuan surat warga</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={18} />
          <input 
            type="text" 
            placeholder="Cari pemohon/no surat..." 
            className="glass-input w-full pl-12 pr-4 py-3 rounded-xl text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex p-1 bg-white/5 rounded-xl w-fit border border-white/10 overflow-x-auto max-w-full">
        {[
          { id: "semua", label: "Semua", icon: Filter },
          { id: "proses", label: "Proses", icon: Clock },
          { id: "selesai", label: "Selesai", icon: CheckCircle },
          { id: "ditolak", label: "Ditolak", icon: X },
        ].map((tab) => {
          const count = tab.id === "semua" ? surats.length : 
                       tab.id === "proses" ? surats.filter(s => s.status === "Sedang di Proses").length :
                       tab.id === "selesai" ? surats.filter(s => s.status === "Di Setujui").length :
                       surats.filter(s => s.status === "Ditolak").length;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id 
                  ? "bg-blue-500 text-white shadow-lg shadow-blue-500/20" 
                  : "text-white/50 hover:text-white hover:bg-white/5"
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
              <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full ${
                activeTab === tab.id ? "bg-white/20" : "bg-white/10"
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase text-white/50 border-b border-white/10 bg-white/5">
                <th className="text-left py-4 px-4 font-semibold">No. Surat</th>
                <th className="text-left py-4 px-4 font-semibold">Pemohon</th>
                <th className="text-left py-4 px-4 hidden md:table-cell font-semibold">Jenis Surat</th>
                <th className="text-left py-4 px-4 hidden sm:table-cell font-semibold">Waktu</th>
                <th className="text-left py-4 px-4 font-semibold">Status</th>
                <th className="text-right py-4 px-4 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-20 text-white/30 italic">Tidak ada pengajuan ditemukan.</td></tr>
              ) : visible.map(s => (
                <tr key={s.id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                  <td className="py-4 px-4 font-mono text-xs text-white/70">{s.noSurat || "-"}</td>
                  <td className="py-4 px-4 font-medium">{s.pemohon}</td>
                  <td className="py-4 px-4 text-white/60 hidden md:table-cell text-xs">{s.type}</td>
                  <td className="py-4 px-4 text-white/40 text-xs hidden sm:table-cell">{s.tanggal} {s.waktu}</td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                      s.status === "Di Setujui" ? "bg-green-500/20 text-green-300 border border-green-500/30" : 
                      s.status === "Ditolak" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" :
                      "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30"
                    }`}>
                      {s.status === "Di Setujui" ? <CheckCircle className="w-3 h-3" /> : s.status === "Ditolak" ? <X className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {s.status}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setSelected(s)} className="p-2 rounded-lg bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 transition-all">
                        <Eye className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button onClick={() => handleDelete(s.id)} className="p-2 rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-all opacity-0 group-hover:opacity-100">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {selected && (
        <SuratDetailModal
          surat={selected}
          isAdmin={isAdmin}
          onClose={() => setSelected(null)}
          onApprove={handleApprove}
        />
      )}
    </motion.div>
  );
}
