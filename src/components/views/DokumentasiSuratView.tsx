"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, Clock, Printer, X, FileText, Search, Trash2, Filter } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import SuratDetailModal from "./SuratDetailModal";

interface SuratRequest {
  id: string;
  noSurat: string;
  type: string;
  pemohon: string;
  tanggal: string;
  waktu: string;
  status: string;
  formData: string;
}

export default function DokumentasiSuratView() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string })?.role === "admin";
  const [suratList, setSuratList] = useState<SuratRequest[]>([]);
  const [viewItem, setViewItem] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"semua" | "proses" | "selesai" | "ditolak">("semua");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const fetchSurat = async () => {
    const res = await fetch("/api/surat");
    setSuratList(await res.json());
  };

  useEffect(() => { fetchSurat(); }, []);

  const handleApprove = async (id: string, noSurat: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/surat/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Di Setujui", noSurat: noSurat }),
      });
      if (res.ok) {
        await fetchSurat();
        setViewItem(null);
      }
    } finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus data pengajuan ini?")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/surat/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchSurat();
      }
    } finally { setLoading(false); }
  };

  const filteredSurats = suratList
    .filter(s => {
      const matchesSearch = s.pemohon.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           (s.noSurat && s.noSurat.toLowerCase().includes(searchTerm.toLowerCase())) ||
                           s.type.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (activeTab === "proses") return matchesSearch && s.status === "Sedang di Proses";
      if (activeTab === "selesai") return matchesSearch && s.status === "Di Setujui";
      if (activeTab === "ditolak") return matchesSearch && s.status === "Ditolak";
      return matchesSearch;
    });


  if (!mounted) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Dokumentasi Surat</h2>
            <p className="text-white/50 text-sm mt-1">Kelola dan cetak seluruh pengajuan surat warga</p>
          </div>
          
          <div className="relative w-full md:w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={18} />
            <input 
              type="text" 
              placeholder="Cari pemohon/no surat..." 
              className="glass-input w-full pl-12 pr-4 py-2.5 rounded-xl text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-white/5 rounded-2xl w-fit max-w-full border border-white/10">
          {[
            { id: "semua", label: "Semua", icon: Filter },
            { id: "proses", label: "Proses", icon: Clock },
            { id: "selesai", label: "Selesai", icon: CheckCircle },
            { id: "ditolak", label: "Ditolak", icon: X },
          ].map((tab) => (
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
                {tab.id === "semua" ? suratList.length : 
                 tab.id === "proses" ? suratList.filter(s => s.status === "Sedang di Proses").length :
                 tab.id === "selesai" ? suratList.filter(s => s.status === "Di Setujui").length :
                 suratList.filter(s => s.status === "Ditolak").length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <GlassCard>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-white/60 text-xs uppercase tracking-wider">
                <th className="pb-3 font-medium pr-4">No. Surat</th>
                <th className="pb-3 font-medium pr-4">Jenis Surat</th>
                <th className="pb-3 font-medium pr-4">Pemohon</th>
                <th className="pb-3 font-medium pr-4 hidden md:table-cell">Tanggal</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredSurats.map(s => (
                <tr key={s.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="py-3 text-sm font-mono pr-4">{s.noSurat || "-"}</td>
                  <td className="py-3 text-sm pr-4">{s.type}</td>
                  <td className="py-3 font-medium pr-4">{s.pemohon}</td>
                  <td className="py-3 text-sm text-white/60 pr-4 hidden md:table-cell">{s.tanggal} {s.waktu}</td>
                  <td className="py-3">
                    <span className={`text-[10px] uppercase px-2 py-1 rounded-full border font-semibold flex items-center gap-1 w-fit ${
                      s.status === "Di Setujui" ? "bg-green-500/20 text-green-300 border-green-500/30" : 
                      s.status === "Ditolak" ? "bg-rose-500/20 text-rose-300 border-rose-500/30" :
                      "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                    }`}>
                      {s.status === "Di Setujui" ? <CheckCircle size={10} /> : s.status === "Ditolak" ? <X size={10} /> : <Clock size={10} />}
                      {s.status}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => { 
                        const parsedData = typeof s.formData === 'string' ? JSON.parse(s.formData) : s.formData;
                        setViewItem({ ...s, formData: parsedData }); 
                      }}
                        className="p-2 hover:bg-blue-500/20 rounded-lg transition-colors text-blue-300"
                        title="Detail"
                      >
                        <FileText size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(s.id)}
                        disabled={loading}
                        className="p-2 hover:bg-rose-500/20 rounded-lg transition-colors text-rose-400 disabled:opacity-50"
                        title="Hapus"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSurats.length === 0 && (
                <tr><td colSpan={6} className="py-20 text-center text-white/40 text-sm flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                    <FileText size={32} className="opacity-20" />
                  </div>
                  <p>Tidak ada data pengajuan surat {activeTab !== "semua" ? `dengan status "${activeTab}"` : ""}</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <AnimatePresence>
        {viewItem && (
          <SuratDetailModal 
            surat={viewItem}
            isAdmin={isAdmin}
            onClose={() => setViewItem(null)}
            onApprove={handleApprove}
            onUpdate={fetchSurat}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
