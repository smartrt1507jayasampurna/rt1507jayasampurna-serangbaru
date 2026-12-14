"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Video,
  Plus,
  Grid,
  Square,
  Shield,
  Phone,
  Edit,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Radio,
  Search,
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import CCTVPlayer from "@/components/cctv/CCTVPlayer";
import CCTVModal, { CCTVData } from "@/components/cctv/CCTVModal";
import { generateWhatsAppLink } from "@/lib/whatsapp";
import { useIdentity } from "@/lib/useIdentity";

export interface CameraRecord {
  id: string;
  name: string;
  location: string;
  streamUrl: string;
  type: string;
  status: string;
  isDemo?: boolean;
  orderIndex?: number;
}

interface CCTVViewProps {
  initialCameras: CameraRecord[];
  userRole?: string;
  satpamPhone?: string;
}

export default function CCTVView({
  initialCameras,
  userRole = "warga",
  satpamPhone = "081298765432",
}: CCTVViewProps) {
  const identity = useIdentity();
  const [cameras, setCameras] = useState<CameraRecord[]>(initialCameras);
  const [viewMode, setViewMode] = useState<"grid" | "single">("grid");
  const [selectedCamIndex, setSelectedCamIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCamera, setEditingCamera] = useState<CameraRecord | null>(null);

  const isAdmin = userRole === "admin";
  const onlineCount = cameras.filter((c) => c.status === "ONLINE").length;
  const offlineCount = cameras.filter((c) => c.status === "OFFLINE").length;

  const filteredCameras = cameras.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.location.toLowerCase().includes(search.toLowerCase())
  );

  const activeCamera = cameras[selectedCamIndex] || cameras[0];

  // Tambah atau Edit Kamera
  const handleSaveCamera = async (data: CCTVData) => {
    if (editingCamera) {
      const res = await fetch(`/api/cctv/${editingCamera.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Gagal mengupdate kamera");
      const updated = await res.json();
      setCameras(cameras.map((c) => (c.id === editingCamera.id ? updated : c)));
    } else {
      const res = await fetch("/api/cctv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Gagal menambahkan kamera");
      const created = await res.json();
      setCameras([...cameras, created]);
    }
  };

  // Hapus Kamera
  const handleDeleteCamera = async (id: string, name: string) => {
    if (!confirm(`Hapus titik kamera "${name}"?`)) return;
    try {
      const res = await fetch(`/api/cctv/${id}`, { method: "DELETE" });
      if (res.ok) {
        setCameras(cameras.filter((c) => c.id !== id));
        if (selectedCamIndex >= cameras.length - 1) {
          setSelectedCamIndex(0);
        }
      }
    } catch (e) {
      alert("Gagal menghapus kamera");
    }
  };

  const waSatpamUrl = satpamPhone
    ? generateWhatsAppLink(
        satpamPhone,
        `Halo Pos Satpam ${identity.rt_name}, saya ingin mengonfirmasi situasi keamanan di lingkungan.`
      )
    : null;

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* 1. HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-wide flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <Video className="w-6 h-6 animate-pulse" />
            </span>
            CCTV Lingkungan & Pemantauan Keamanan {identity.rt_name}
          </h2>
          <p className="text-sm text-white/60 mt-1">
            Monitoring terpadu 24 jam real-time situasi keamanan dan fasilitas umum warga {identity.rt_name}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {waSatpamUrl && (
            <a
              href={waSatpamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-bold text-white transition-all shadow-lg shadow-emerald-950/40 border border-emerald-400/40"
            >
              <Phone className="w-4 h-4" />
              <span>Hubungi Satpam</span>
            </a>
          )}

          {isAdmin && (
            <button
              onClick={() => {
                setEditingCamera(null);
                setIsModalOpen(true);
              }}
              className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold text-white transition-all shadow-lg shadow-blue-600/30 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kamera</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. STATS & CONTROL BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <GlassCard className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-white/60 uppercase font-semibold">Total Titik CCTV</p>
              <p className="text-xl font-black text-white">{cameras.length} Kamera</p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-white/60 uppercase font-semibold">Kamera Aktif (Live)</p>
              <p className="text-xl font-black text-emerald-400">{onlineCount} Online</p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-white/60 uppercase font-semibold">Pos Jaga Keamanan</p>
              <p className="text-xl font-black text-amber-300">Siaga 24 Jam</p>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* 3. TOOLBAR LAYOUT (GRID VS SINGLE) & FILTER */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-white/10">
        {/* Layout Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-white/5 rounded-2xl border border-white/10 self-start">
          <button
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === "grid"
                ? "bg-blue-600 text-white shadow-md"
                : "text-white/60 hover:text-white"
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Mode Grid (Multi)</span>
          </button>
          <button
            onClick={() => setViewMode("single")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === "single"
                ? "bg-blue-600 text-white shadow-md"
                : "text-white/60 hover:text-white"
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            <span>Fokus 1 Kamera</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40" />
          <input
            type="text"
            placeholder="Cari kamera atau lokasi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-xs text-white outline-none"
          />
        </div>
      </div>

      {/* 4. TAMPILAN KAMERA */}
      {filteredCameras.length === 0 ? (
        <GlassCard className="p-12 text-center text-white/50">
          <Video className="w-12 h-12 mx-auto mb-3 text-white/30" />
          <p className="text-base font-semibold">Tidak ada kamera ditemukan.</p>
          <p className="text-xs mt-1">Gunakan tombol &quot;Tambah Kamera&quot; untuk menghubungkan stream CCTV.</p>
        </GlassCard>
      ) : viewMode === "grid" ? (
        /* MODE A: MULTI-CAMERA GRID (2x2) */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredCameras.map((cam, idx) => (
            <div key={cam.id} className="space-y-2">
              <CCTVPlayer
                id={cam.id}
                name={cam.name}
                location={cam.location}
                streamUrl={cam.streamUrl}
                type={cam.type}
                status={cam.status}
              />

              {/* Action Bar Kamera (Admin) */}
              {isAdmin && (
                <div className="flex items-center justify-between px-2 text-xs text-white/60">
                  <span className="truncate max-w-[200px]">
                    {cam.name} ({cam.type.toUpperCase()})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingCamera(cam);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-blue-500/20 text-blue-400 transition-colors"
                      title="Edit Pengaturan Kamera"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCamera(cam.id, cam.name)}
                      className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                      title="Hapus Kamera"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* MODE B: FOKUS 1 KAMERA (THEATER VIEW) */
        <div className="space-y-4">
          {activeCamera && (
            <div className="w-full max-w-4xl mx-auto space-y-2">
              <CCTVPlayer
                id={activeCamera.id}
                name={activeCamera.name}
                location={activeCamera.location}
                streamUrl={activeCamera.streamUrl}
                type={activeCamera.type}
                status={activeCamera.status}
                isFocused={true}
              />

              {isAdmin && (
                <div className="flex items-center justify-between px-2 text-xs text-white/60">
                  <span>{activeCamera.name} - {activeCamera.location}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingCamera(activeCamera);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-blue-500/20 text-blue-400 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCamera(activeCamera.id, activeCamera.name)}
                      className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Thumbnail Strip untuk Memilih Kamera */}
          <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 max-w-4xl mx-auto">
            {cameras.map((cam, idx) => (
              <button
                key={cam.id}
                onClick={() => setSelectedCamIndex(idx)}
                className={`p-2.5 rounded-xl border text-left shrink-0 transition-all ${
                  selectedCamIndex === idx
                    ? "bg-blue-600/30 border-blue-400 shadow-md ring-2 ring-blue-500/50"
                    : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      cam.status === "ONLINE" ? "bg-emerald-400" : "bg-red-400"
                    }`}
                  />
                  <span className="font-bold text-xs text-white truncate max-w-[140px]">
                    {cam.name}
                  </span>
                </div>
                <p className="text-[10px] text-white/50 truncate max-w-[140px]">{cam.location}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. MODAL TAMBAH / EDIT KAMERA */}
      <CCTVModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveCamera}
        editData={editingCamera}
      />
    </motion.div>
  );
}

