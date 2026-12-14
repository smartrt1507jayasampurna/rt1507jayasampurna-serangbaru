"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Video, X, CheckCircle, AlertCircle, Sparkles, Link, MapPin, Tv } from "lucide-react";
import { useIdentity } from "@/lib/useIdentity";

export interface CCTVData {
  id?: string;
  name: string;
  location: string;
  streamUrl: string;
  type: string;
  status: string;
}

interface CCTVModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CCTVData) => Promise<void>;
  editData?: CCTVData | null;
}

export default function CCTVModal({
  isOpen,
  onClose,
  onSave,
  editData,
}: CCTVModalProps) {
  const identity = useIdentity();
  const [form, setForm] = useState<CCTVData>({
    name: "",
    location: "",
    streamUrl: "",
    type: "hls",
    status: "ONLINE",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editData) {
      setForm(editData);
    } else {
      setForm({
        name: "",
        location: "",
        streamUrl: "",
        type: "hls",
        status: "ONLINE",
      });
    }
  }, [editData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.streamUrl) {
      alert("Nama kamera dan URL Streaming wajib diisi!");
      return;
    }

    setLoading(true);
    try {
      await onSave(form);
      onClose();
    } catch (err: any) {
      alert("Gagal menyimpan kamera: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const setPreset = (presetType: string) => {
    if (presetType === "hls") {
      setForm({
        ...form,
        type: "hls",
        streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
      });
    } else if (presetType === "mp4") {
      setForm({
        ...form,
        type: "hls",
        streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      });
    } else if (presetType === "embed") {
      setForm({
        ...form,
        type: "embed",
        streamUrl: "https://www.youtube.com/embed/live_stream?channel=UC4R8DWoMoI7CAwX8_BQxT7w",
      });
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative w-full max-w-lg bg-slate-900 border border-blue-500/30 rounded-3xl shadow-2xl p-5 sm:p-7 text-white my-auto max-h-[92vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg shadow-blue-600/30">
                <Video className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold">
                  {editData ? "Edit Kamera CCTV" : "Tambah Kamera CCTV"}
                </h3>
                <p className="text-xs text-white/60">
                  Konfigurasi titik kamera dan sumber video streaming {identity.rt_name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="overflow-y-auto py-4 space-y-4 flex-1 pr-1">
            {/* Nama Kamera */}
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5">
                Nama Kamera <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Kamera 05 - Pos Ronda Barat"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none"
              />
            </div>

            {/* Lokasi */}
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-400" />
                Lokasi Penempatan
              </label>
              <input
                type="text"
                placeholder="Contoh: Perempatan Blok C / Gerbang Belakang"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none"
              />
            </div>

            {/* Tipe Sumber Video & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5 flex items-center gap-1">
                  <Tv className="w-3.5 h-3.5 text-blue-400" />
                  Format Streaming
                </label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none"
                >
                  <option value="hls">HLS / m3u8 / MP4 (Direkomendasikan)</option>
                  <option value="embed">Embed / Iframe / YouTube Live</option>
                  <option value="snapshot">Snapshot Auto-Refresh</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">
                  Status Kamera
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none"
                >
                  <option value="ONLINE">🟢 ONLINE (Aktif)</option>
                  <option value="OFFLINE">🔴 OFFLINE (Nonaktif)</option>
                </select>
              </div>
            </div>

            {/* URL Streaming */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-white/70 flex items-center gap-1">
                  <Link className="w-3.5 h-3.5 text-blue-400" />
                  URL Streaming CCTV <span className="text-red-400">*</span>
                </label>
              </div>
              <input
                type="text"
                required
                placeholder="https://domain.com/live/camera1.m3u8"
                value={form.streamUrl}
                onChange={(e) => setForm({ ...form, streamUrl: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-xs sm:text-sm font-mono text-blue-300 outline-none"
              />
              <p className="text-[11px] text-white/40 mt-1">
                Masukkan URL HLS (`.m3u8`), WebRTC HTTP, direct MP4, atau link embed iframe.
              </p>
            </div>

            {/* Quick Demo Presets */}
            <div className="pt-2 border-t border-white/10">
              <span className="text-[11px] font-bold text-white/60 flex items-center gap-1 mb-2">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Pilihan Preset Cepat (Untuk Uji Coba):
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPreset("hls")}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80 transition-colors"
                >
                  📺 HLS Live Mux (.m3u8)
                </button>
                <button
                  type="button"
                  onClick={() => setPreset("mp4")}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80 transition-colors"
                >
                  📹 Demo Pos Satpam (MP4)
                </button>
                <button
                  type="button"
                  onClick={() => setPreset("embed")}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80 transition-colors"
                >
                  🌐 Embed Web Stream
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10 shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs sm:text-sm font-bold text-white transition-all disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-black text-xs sm:text-sm text-white shadow-xl shadow-blue-950/40 disabled:opacity-50 transition-all active:scale-95"
              >
                <CheckCircle className="w-4 h-4" />
                {loading ? "Menyimpan..." : "Simpan Kamera"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

