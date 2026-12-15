"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Plus, Edit, Trash2, X, Upload, Image } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

interface Item { id: string; nama: string; jumlah: number; fotoUrl?: string | null; }

export default function InventarisView({ initialItems, userRole }: { initialItems: Item[]; userRole: string }) {
  const [items, setItems] = useState<Item[]>(initialItems);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ nama: "", jumlah: "1", fotoUrl: "" });
  const [search, setSearch] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const fileRef = useRef<HTMLInputElement>(null);
  const isAdmin = userRole === "admin";
  const canAddInventaris = userRole === "admin" || userRole === "sekretaris";

  const openAdd = () => { setEditId(null); setForm({ nama: "", jumlah: "1", fotoUrl: "" }); setFotoFile(null); setPreview(null); setShowModal(true); };
  const openEdit = (item: Item) => { setEditId(item.id); setForm({ nama: item.nama, jumlah: String(item.jumlah), fotoUrl: item.fotoUrl || "" }); setFotoFile(null); setPreview(item.fotoUrl || null); setShowModal(true); };

  const handleFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFotoFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setLoading(true);
    const fd = new FormData();
    fd.append("nama", form.nama);
    fd.append("jumlah", form.jumlah);
    if (fotoFile) fd.append("foto", fotoFile);
    if (editId && !fotoFile) fd.append("fotoUrl", form.fotoUrl);

    if (editId) {
      const res = await fetch(`/api/inventaris/${editId}`, { method: "PUT", body: fd });
      const updated = await res.json();
      setItems(items.map(i => i.id === editId ? updated : i));
    } else {
      const res = await fetch("/api/inventaris", { method: "POST", body: fd });
      const created = await res.json();
      setItems([...items, created]);
    }
    setShowModal(false); setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus item ini?")) return;
    await fetch(`/api/inventaris/${id}`, { method: "DELETE" });
    setItems(items.filter(i => i.id !== id));
  };

  const filteredItems = items.filter(i => 
    i.nama.toLowerCase().includes(search.toLowerCase())
  );

  if (!mounted) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/20"></div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><Package className="w-6 h-6 text-purple-400" /> Inventaris RT</h2>
          <p className="text-white/60 text-sm mt-1">{items.length} jenis barang</p>
        </div>
        {canAddInventaris && (
          <button onClick={openAdd} className="flex items-center gap-3 px-6 py-3 rounded-2xl text-base font-bold text-white shadow-lg shadow-purple-500/30 transition-all" style={{ background: "linear-gradient(135deg, #8b5cf6, #7c3aed)" }}>
            <Plus className="w-4 h-4" /> Tambah Item
          </button>
        )}
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <svg className="h-5 w-5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          className="glass-input w-full pl-12 pr-4 py-4 rounded-2xl text-base"
          placeholder="Cari barang inventaris..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredItems.length === 0 ? (
          <GlassCard className="col-span-full"><p className="text-center text-white/40 py-8">Tidak ada barang yang ditemukan.</p></GlassCard>
        ) : filteredItems.map(item => (
          <motion.div key={item.id} layout>
            <GlassCard className="flex flex-col">
              <div className="w-full h-36 rounded-xl mb-3 overflow-hidden flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)" }}>
                {item.fotoUrl ? (
                  <img src={item.fotoUrl} alt={item.nama} className="w-full h-full object-cover" />
                ) : (
                  <Image className="w-10 h-10 text-white/20" />
                )}
              </div>
              <h3 className="font-semibold mb-1 truncate">{item.nama}</h3>
              <p className="text-sm text-white/60 mb-3">Jumlah: <span className="text-white font-medium">{item.jumlah}</span></p>
              {isAdmin && (
                <div className="flex gap-2 mt-auto">
                  <button onClick={() => openEdit(item)} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs text-blue-400 hover:bg-blue-500/20 transition-colors"><Edit className="w-3 h-3" /> Edit</button>
                  <button onClick={() => handleDelete(item.id)} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs text-red-400 hover:bg-red-500/20 transition-colors"><Trash2 className="w-3 h-3" /> Hapus</button>
                </div>
              )}
            </GlassCard>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-900">{editId ? "Edit Item" : "Tambah Item Baru"}</h3>
                <button type="button" onClick={() => setShowModal(false)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-slate-700">Nama Barang</label>
                  <input required className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" placeholder="Contoh: Tenda Lipat, Kursi Plastik" value={form.nama} onChange={e => setForm({ ...form, nama: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-slate-700">Jumlah</label>
                  <input required type="number" className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" value={form.jumlah} onChange={e => setForm({ ...form, jumlah: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-slate-700">Foto Barang</label>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFoto} />
                  <button type="button" onClick={() => fileRef.current?.click()} className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl border-2 border-dashed border-slate-300 text-base text-slate-600 hover:border-violet-400 hover:text-violet-700 transition-all bg-slate-50">
                    <Upload className="w-5 h-5" /> {fotoFile ? fotoFile.name : "Klik untuk upload foto"}
                  </button>
                  {preview && <img src={preview} alt="preview" className="mt-2 w-full h-32 object-cover rounded-xl" />}
                </div>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="flex gap-4 mt-8">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold transition-colors">Batal</button>
                <button type="submit" disabled={loading || !form.nama || !form.jumlah || !(fotoFile || form.fotoUrl)} className="flex-1 py-3.5 rounded-2xl text-base font-bold text-white shadow-lg shadow-purple-500/30 transition-all disabled:opacity-50" style={{ background: "linear-gradient(135deg, #8b5cf6, #7c3aed)" }}>
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
