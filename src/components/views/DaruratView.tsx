"use client";

import { useState, useEffect } from "react";
import {
  Siren,
  ShieldAlert,
  Ambulance,
  Flame,
  AlertTriangle,
  MapPin,
  Phone,
  CheckCircle,
  Clock,
  Send,
  ExternalLink,
  Trash2,
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import { generateWhatsAppLink } from "@/lib/whatsapp";
import { useIdentity } from "@/lib/useIdentity";

interface AlertRecord {
  id: string;
  namaPelapor: string;
  lokasi: string;
  kategori: string;
  keterangan?: string | null;
  gpsCoords?: string | null;
  noHp?: string | null;
  status: string;
  ditanganiOleh?: string | null;
  createdAt: string;
}

export default function DaruratView({
  initialAlerts,
  userRole,
}: {
  initialAlerts: AlertRecord[];
  userRole: string;
}) {
  const [alerts, setAlerts] = useState<AlertRecord[]>(initialAlerts);
  const [filter, setFilter] = useState("SEMUA");
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const identity = useIdentity();
  const isAdmin = userRole === "admin";

  const totalAktif = alerts.filter((a) => a.status === "AKTIF").length;
  const totalDitangani = alerts.filter((a) => a.status === "DITANGANI").length;
  const totalSelesai = alerts.filter((a) => a.status === "SELESAI").length;

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch("/api/panic", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setAlerts(
          alerts.map((a) => (a.id === id ? { ...a, status, ditanganiOleh: "Pengurus RT" } : a))
        );
      }
    } catch (e) {
      alert("Gagal memperbarui status");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus riwayat sinyal darurat ini?")) return;
    try {
      const res = await fetch(`/api/panic?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setAlerts((prev) => prev.filter((a) => a.id !== id));
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal menghapus sinyal darurat");
      }
    } catch {
      alert("Terjadi kesalahan saat menghapus sinyal darurat");
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (filter === "SEMUA") return true;
    return a.status === filter;
  });

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case "Medis":
        return { icon: Ambulance, color: "bg-blue-500/20 text-blue-400 border-blue-500/30" };
      case "Kebakaran":
        return { icon: Flame, color: "bg-orange-500/20 text-orange-400 border-orange-500/30" };
      case "Bencana":
        return { icon: AlertTriangle, color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" };
      default:
        return { icon: ShieldAlert, color: "bg-red-500/20 text-red-400 border-red-500/30" };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "AKTIF":
        return "bg-red-500/20 text-red-400 border-red-500/40 animate-pulse font-black";
      case "DITANGANI":
        return "bg-amber-500/20 text-amber-400 border-amber-500/40 font-bold";
      case "SELESAI":
        return "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
      default:
        return "bg-slate-700 text-white/70";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-wide flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-red-600/20 border border-red-500/30 text-red-400">
              <Siren className="w-6 h-6 animate-pulse" />
            </span>
            Pusat Komando Darurat & Panic Button
          </h2>
          <p className="text-sm text-white/60 mt-1">
            Monitoring sinyal darurat warga {identity.rt_name} &amp; integrasi respon cepat via WhatsApp
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <GlassCard className="p-4 border-l-4 border-l-red-500">
          <p className="text-xs text-white/60 uppercase font-semibold">Darurat Aktif</p>
          <p className="text-3xl font-black text-red-400 mt-1">{totalAktif}</p>
        </GlassCard>
        <GlassCard className="p-4 border-l-4 border-l-amber-500">
          <p className="text-xs text-white/60 uppercase font-semibold">Sedang Ditangani</p>
          <p className="text-3xl font-black text-amber-400 mt-1">{totalDitangani}</p>
        </GlassCard>
        <GlassCard className="p-4 border-l-4 border-l-emerald-500">
          <p className="text-xs text-white/60 uppercase font-semibold">Selesai</p>
          <p className="text-3xl font-black text-emerald-400 mt-1">{totalSelesai}</p>
        </GlassCard>
        <GlassCard className="p-4 border-l-4 border-l-blue-500">
          <p className="text-xs text-white/60 uppercase font-semibold">Total Insiden</p>
          <p className="text-3xl font-black text-white mt-1">{alerts.length}</p>
        </GlassCard>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        {["SEMUA", "AKTIF", "DITANGANI", "SELESAI"].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              filter === st
                ? "bg-white/20 text-white shadow-inner"
                : "text-white/60 hover:text-white hover:bg-white/10"
            }`}
          >
            {st} {st === "AKTIF" && totalAktif > 0 ? `(${totalAktif})` : ""}
          </button>
        ))}
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <GlassCard className="p-12 text-center text-white/50">
            <CheckCircle className="w-12 h-12 mx-auto mb-3 text-emerald-400/40" />
            <p className="text-base font-semibold">Tidak ada insiden darurat pada status ini.</p>
            <p className="text-xs mt-1">Lingkungan aman dan terkendali.</p>
          </GlassCard>
        ) : (
          filteredAlerts.map((item) => {
            const catBadge = getCategoryBadge(item.kategori);
            const CatIcon = catBadge.icon;
            const waUrl = item.noHp
              ? generateWhatsAppLink(
                  item.noHp,
                  `Halo ${item.namaPelapor}, kami dari Pengurus ${identity.rt_name} telah merespons sinyal darurat Anda (${item.kategori}). Petugas sedang bergerak ke lokasi.`
                )
              : `https://wa.me/?text=${encodeURIComponent(
                  `Halo ${item.namaPelapor}, kami dari Pengurus ${identity.rt_name} merespons sinyal darurat Anda (${item.kategori}).`
                )}`;

            return (
              <GlassCard
                key={item.id}
                className={`p-5 transition-all border ${
                  item.status === "AKTIF"
                    ? "border-red-500/60 shadow-[0_0_20px_rgba(239,68,68,0.2)] bg-red-950/20"
                    : "border-white/10"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left Detail */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border font-semibold ${catBadge.color}`}
                      >
                        <CatIcon className="w-3.5 h-3.5" />
                        {item.kategori}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getStatusBadge(item.status)}`}>
                        {item.status}
                      </span>
                      <span className="text-xs text-white/50 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {mounted ? new Date(item.createdAt).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }) : "..."}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-white flex items-center gap-2">
                        {item.namaPelapor}
                        {item.noHp && <span className="text-xs font-normal text-white/60">({item.noHp})</span>}
                      </h4>
                      <p className="text-sm text-white/80 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-4 h-4 text-red-400 shrink-0" />
                        <span>{item.lokasi}</span>
                      </p>
                    </div>

                    {item.keterangan && (
                      <p className="text-xs text-white/70 bg-white/5 p-2 rounded-lg border border-white/10 italic">
                        &ldquo;{item.keterangan}&rdquo;
                      </p>
                    )}

                    {item.ditanganiOleh && (
                      <p className="text-xs text-white/50">
                        Ditangani oleh: <span className="text-white/80 font-medium">{item.ditanganiOleh}</span>
                      </p>
                    )}
                  </div>

                  {/* Kolom Aksi Tanggap Cepat: Hubungi WA, Sedang Ditangani, Selesai - SELALU TERLIHAT */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-wrap pt-2 border-t border-white/10 md:border-t-0 md:pt-0">
                    {item.gpsCoords && (
                      <a
                        href={`https://maps.google.com/?q=${item.gpsCoords}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 border border-blue-500/40 text-xs font-bold text-blue-300 transition-all shadow-md shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Peta GPS
                      </a>
                    )}

                    {/* 1. Kolom Hubungi WA */}
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-black text-white transition-all shadow-lg shadow-emerald-950/40 border border-emerald-400/40 shrink-0"
                    >
                      <Phone className="w-4 h-4" />
                      Hubungi WA {item.noHp ? `(${item.noHp})` : ""}
                    </a>

                    {/* 2. Kolom Sedang Ditangani */}
                    <button
                      onClick={() => handleUpdateStatus(item.id, "DITANGANI")}
                      className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black transition-all shadow-md shrink-0 ${
                        item.status === "DITANGANI"
                          ? "bg-amber-400 text-slate-950 ring-2 ring-amber-300 shadow-amber-950/40"
                          : "bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40"
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      {item.status === "DITANGANI" ? "Sedang Ditangani ✓" : "Sedang Ditangani"}
                    </button>

                    {/* 3. Kolom Selesai */}
                    <button
                      onClick={() => handleUpdateStatus(item.id, "SELESAI")}
                      className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black transition-all shadow-md shrink-0 ${
                        item.status === "SELESAI"
                          ? "bg-emerald-500 text-slate-950 ring-2 ring-emerald-300 shadow-emerald-950/40"
                          : "bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-emerald-500/50"
                      }`}
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      {item.status === "SELESAI" ? "Selesai ✓" : "Selesai"}
                    </button>

                    {/* 4. Tombol Delete (Khusus Admin) */}
                    {isAdmin && (
                      <button
                        onClick={() => handleDelete(item.id)}
                        title="Hapus Riwayat Darurat"
                        className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-all shadow-md shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })
        )}
      </div>
    </div>
  );
}

