"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, Plus, TrendingUp, TrendingDown, X, Search, Edit, Trash2, Download, Camera, Receipt, Eye } from "lucide-react";
import * as XLSX from "xlsx";
import GlassCard from "@/components/ui/GlassCard";
import ScanStrukModal from "@/components/kas/ScanStrukModal";

interface KasRecord {
  id: string;
  tanggal: string;
  keterangan: string;
  tipe: string;
  jumlah: number;
  buktiFoto?: string | null;
}
const emptyForm = { tanggal: new Date().toISOString().split("T")[0], keterangan: "", tipe: "pemasukan", jumlah: "" };

export default function KasView({ initialKas, userRole }: { initialKas: KasRecord[]; userRole: string }) {
  const [kasList, setKasList] = useState<KasRecord[]>(initialKas);
  const [showModal, setShowModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [previewNota, setPreviewNota] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const isAdmin = userRole === "admin";

  const totalPemasukan = kasList.filter(k => k.tipe === "pemasukan").reduce((s, k) => s + k.jumlah, 0);
  const totalPengeluaran = kasList.filter(k => k.tipe === "pengeluaran").reduce((s, k) => s + k.jumlah, 0);
  const saldo = totalPemasukan - totalPengeluaran;

  const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (k: KasRecord) => {
    setEditId(k.id);
    setForm({
      tanggal: k.tanggal.split("T")[0],
      keterangan: k.keterangan,
      tipe: k.tipe,
      jumlah: String(k.jumlah)
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.tanggal || !form.jumlah) {
      alert("Semua field harus diisi!");
      return;
    }
    const date = new Date(form.tanggal);
    if (isNaN(date.getTime())) {
      alert("Format tanggal tidak valid!");
      return;
    }

    setLoading(true);
    try {
      if (editId) {
        const res = await fetch(`/api/kas/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, tanggal: date.toISOString(), jumlah: parseFloat(form.jumlah) })
        });
        const updated = await res.json();
        setKasList(kasList.map(k => k.id === editId ? updated : k));
      } else {
        const res = await fetch("/api/kas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, tanggal: date.toISOString(), jumlah: parseFloat(form.jumlah) })
        });
        const created = await res.json();
        setKasList([created, ...kasList]);
      }
      setShowModal(false);
      setForm(emptyForm);
    } catch (e) {
      console.error(e);
      alert("Gagal menyimpan transaksi");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus transaksi ini?")) return;
    try {
      await fetch(`/api/kas/${id}`, { method: "DELETE" });
      setKasList(kasList.filter(k => k.id !== id));
    } catch (e) {
      console.error(e);
      alert("Gagal menghapus transaksi");
    }
  };

  const handleExportExcel = () => {
    // Menentukan teks bulan
    let monthStr = "-";
    if (kasList.length > 0) {
      const dates = kasList.map(k => new Date(k.tanggal)).filter(d => !isNaN(d.getTime()));
      if (dates.length > 0) {
        dates.sort((a, b) => a.getTime() - b.getTime());
        const startMonth = dates[0].toLocaleString('id-ID', { month: 'long', year: 'numeric' }).toUpperCase();
        const endMonth = dates[dates.length - 1].toLocaleString('id-ID', { month: 'long', year: 'numeric' }).toUpperCase();
        monthStr = startMonth === endMonth ? startMonth : `${startMonth} - ${endMonth}`;
      }
    }

    const aoaData: any[][] = [];
    aoaData.push(["", "", "", "", "", ""]);
    aoaData.push(["", "LAPORAN KEUANGAN KAS", "", "", "", ""]);
    aoaData.push(["", "RT 004 RW 016", "", "", "", ""]);
    aoaData.push(["", "", "", "", "", ""]);
    aoaData.push(["BULAN : " + monthStr, "", "", "", "", ""]);
    aoaData.push(["NO", "TANGGAL", "URAIAN", "PEMASUKAN", "PENGELUARAN", "SALDO"]);

    const sortedKas = [...kasList].sort((a, b) => {
      const da = new Date(a.tanggal).getTime();
      const db = new Date(b.tanggal).getTime();
      return (isNaN(da) ? 0 : da) - (isNaN(db) ? 0 : db);
    });

    let currentSaldo = 0;
    let totalPemasukan = 0;
    let totalPengeluaran = 0;

    sortedKas.forEach((k, index) => {
      const d = new Date(k.tanggal);
      const tanggalFormat = isNaN(d.getTime()) ? k.tanggal : d.toLocaleDateString("id-ID");
      const isPemasukan = k.tipe === "pemasukan";
      const pemasukan = isPemasukan ? k.jumlah : 0;
      const pengeluaran = !isPemasukan ? k.jumlah : 0;
      
      currentSaldo += pemasukan - pengeluaran;
      totalPemasukan += pemasukan;
      totalPengeluaran += pengeluaran;

      aoaData.push([
        index + 1,
        tanggalFormat,
        k.keterangan.toUpperCase(),
        pemasukan > 0 ? pemasukan : "",
        pengeluaran > 0 ? pengeluaran : "",
        currentSaldo
      ]);
    });

    // Total Row
    aoaData.push(["TOTAL", "", "", totalPemasukan, totalPengeluaran, ""]);

    const worksheet = XLSX.utils.aoa_to_sheet(aoaData);

    // Styling/Merging
    if (!worksheet['!merges']) worksheet['!merges'] = [];
    worksheet['!merges'].push(
      { s: { r: 1, c: 1 }, e: { r: 1, c: 5 } }, // Title
      { s: { r: 2, c: 1 }, e: { r: 2, c: 5 } }, // Subtitle
      { s: { r: 4, c: 0 }, e: { r: 4, c: 2 } }, // Bulan
      { s: { r: aoaData.length - 1, c: 0 }, e: { r: aoaData.length - 1, c: 2 } } // TOTAL
    );

    worksheet['!cols'] = [
      { wch: 6 },   // NO
      { wch: 15 },  // TANGGAL
      { wch: 40 },  // URAIAN
      { wch: 15 },  // PEMASUKAN
      { wch: 15 },  // PENGELUARAN
      { wch: 15 }   // SALDO
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Kas");
    XLSX.writeFile(workbook, `Laporan_Kas_RT_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const filteredKas = kasList.filter(k => 
    k.keterangan.toLowerCase().includes(search.toLowerCase()) ||
    k.tipe.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><Wallet className="w-6 h-6 text-green-400" /> Kas RT</h2>
          <p className="text-white/60 text-sm mt-1">{kasList.length} transaksi tercatat</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button onClick={handleExportExcel} className="flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold text-white transition-all bg-white/10 hover:bg-white/20 border border-white/20">
            <Download className="w-4 h-4" /> Export Excel
          </button>
          {isAdmin && (
            <>
              <button
                onClick={() => setShowScanModal(true)}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm sm:text-base font-extrabold text-white transition-all shadow-lg shadow-violet-600/30 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-95"
              >
                <Camera className="w-4 h-4" /> Scan / Foto Struk
              </button>
              <button onClick={openAdd} className="flex items-center gap-2.5 px-5 py-3 rounded-2xl text-sm sm:text-base font-bold text-white transition-all shadow-lg shadow-emerald-500/30" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                <Plus className="w-4 h-4" /> Tambah Transaksi
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Pemasukan", value: fmt(totalPemasukan), icon: TrendingUp, color: "from-green-500 to-emerald-600" },
          { label: "Total Pengeluaran", value: fmt(totalPengeluaran), icon: TrendingDown, color: "from-red-500 to-rose-600" },
          { label: "Saldo Kas", value: fmt(saldo), icon: Wallet, color: saldo >= 0 ? "from-blue-500 to-blue-600" : "from-red-500 to-red-600" },
        ].map(s => (
          <GlassCard key={s.label} className="flex items-center gap-4">
            <div className={`p-3 rounded-xl bg-gradient-to-br ${s.color}`}><s.icon className="w-5 h-5 text-white" /></div>
            <div><p className="text-xs text-white/60">{s.label}</p><p className="font-bold text-lg">{s.value}</p></div>
          </GlassCard>
        ))}
      </div>

      <GlassCard>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input 
            className="glass-input w-full pl-12 pr-6 py-4 rounded-2xl text-base" 
            placeholder="Cari keterangan atau tipe..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs uppercase text-white/50 border-b border-white/10">
              <th className="text-left py-3 px-2">Tanggal</th>
              <th className="text-left py-3 px-2">Keterangan</th>
              <th className="text-left py-3 px-2">Tipe</th>
              <th className="text-right py-3 px-2">Jumlah</th>
              {isAdmin && <th className="text-right py-3 px-2">Aksi</th>}
            </tr></thead>
            <tbody>
              {filteredKas.length === 0 ? (
                <tr><td colSpan={isAdmin ? 5 : 4} className="text-center py-8 text-white/40">Belum ada transaksi.</td></tr>
              ) : filteredKas.map(k => (
                <tr key={k.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="py-3 px-2 text-white/60">
                    {mounted ? (() => {
                      const d = new Date(k.tanggal);
                      return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("id-ID");
                    })() : "..."}
                  </td>
                  <td className="py-3 px-2 font-medium">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span>{k.keterangan}</span>
                      {k.buktiFoto && (
                        <button
                          onClick={() => setPreviewNota(k.buktiFoto || null)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 text-[11px] font-bold border border-violet-500/30 transition-all cursor-pointer"
                          title="Klik untuk melihat foto struk"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>Lihat Nota</span>
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${k.tipe === "pemasukan" ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                      {k.tipe === "pemasukan" ? "Pemasukan" : "Pengeluaran"}
                    </span>
                  </td>
                  <td className={`py-3 px-2 text-right font-semibold ${k.tipe === "pemasukan" ? "text-green-400" : "text-red-400"}`}>
                    {k.tipe === "pemasukan" ? "+" : "-"}{fmt(k.jumlah)}
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-2 text-right">
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => openEdit(k)} className="p-1.5 rounded-lg hover:bg-blue-500/20 text-blue-400 transition-colors"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(k.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="glass-card w-full max-w-md">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">{editId ? "Edit Transaksi" : "Tambah Transaksi"}</h3>
                <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-4">
                {[
                  { key: "tanggal", label: "Tanggal", type: "date" },
                  { key: "keterangan", label: "Keterangan", type: "text" },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-sm font-medium mb-1.5 text-white/80">{f.label}</label>
                    <input type={f.type} className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" value={(form as Record<string, string>)[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">Tipe</label>
                  <select className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" value={form.tipe} onChange={e => setForm({ ...form, tipe: e.target.value })}>
                    <option value="pemasukan" className="bg-slate-800">Pemasukan</option>
                    <option value="pengeluaran" className="bg-slate-800">Pengeluaran</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">Jumlah (Rp)</label>
                  <input type="number" className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" value={form.jumlah} onChange={e => setForm({ ...form, jumlah: e.target.value })} />
                </div>
              </div>
              <div className="flex gap-4 mt-8">
                <button onClick={() => setShowModal(false)} className="flex-1 py-4 rounded-2xl bg-white/10 hover:bg-white/15 text-base font-medium transition-colors">Batal</button>
                <button onClick={handleSave} disabled={loading} className="flex-1 py-4 rounded-2xl text-base font-bold text-white transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-60" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Scan / Foto Struk Pembelian Otomatis */}
      <ScanStrukModal
        isOpen={showScanModal}
        onClose={() => setShowScanModal(false)}
        onSuccess={(newRecord) => {
          setKasList([newRecord, ...kasList]);
        }}
      />

      {/* Modal Preview Foto Nota / Struk Pembelian */}
      <AnimatePresence>
        {previewNota && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={() => setPreviewNota(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-lg w-full bg-slate-900 border border-white/20 rounded-3xl p-4 overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
                <span className="text-sm font-bold flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-violet-400" />
                  Bukti Nota / Struk Pembelian
                </span>
                <button
                  onClick={() => setPreviewNota(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
              <div className="rounded-2xl overflow-hidden max-h-[70vh] bg-black flex items-center justify-center">
                <img
                  src={previewNota}
                  alt="Bukti Struk"
                  className="max-h-[70vh] w-auto object-contain rounded-xl"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
