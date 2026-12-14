"use client";

import { useState, useEffect } from "react";
import { MessageSquare, Phone, Key, Save, CheckCircle, ExternalLink, Send } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import { generateWhatsAppLink } from "@/lib/whatsapp";
import { useIdentity } from "@/lib/useIdentity";

export default function WhatsAppSettingsCard() {
  const identity = useIdentity();
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState({
    whatsapp_rt: "",
    whatsapp_satpam: "",
    fonnte_token: "",
  });

  useEffect(() => {
    fetch("/api/settings/whatsapp")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) {
          setConfig({
            whatsapp_rt: data.whatsapp_rt || "",
            whatsapp_satpam: data.whatsapp_satpam || "",
            fonnte_token: data.fonnte_token || "",
          });
        }
      })
      .catch(console.error);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);

    try {
      const res = await fetch("/api/settings/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 4000);
      } else {
        alert("Gagal menyimpan pengaturan WhatsApp");
      }
    } catch (e) {
      alert("Terjadi kesalahan saat menyimpan pengaturan");
    } finally {
      setLoading(false);
    }
  };

  const testWaLink = generateWhatsAppLink(
    config.whatsapp_rt,
    `Halo Pengurus ${identity.rt_name} ${identity.rw_name} ${identity.wilayah_name}, ini adalah pesan uji coba integrasi WhatsApp ${identity.app_title}. Sistem notifikasi darurat & persuratan telah aktif!`
  );

  return (
    <GlassCard className="p-6 space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-white/10">
        <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
          <MessageSquare className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-white">Integrasi WhatsApp & Kontak Darurat</h3>
          <p className="text-xs text-white/60 mt-0.5">
            Konfigurasi nomor WhatsApp tujuan Panic Button, notifikasi surat, dan WhatsApp Gateway
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Nomor WA Ketua RT */}
        <div>
          <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-1.5">
            Nomor WhatsApp Ketua RT / Pengurus:
          </label>
          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              className="glass-input w-full pl-12 pr-4 py-3 rounded-xl text-sm"
              placeholder="0812xxxxxxxx / 62812xxxxxxxx"
              value={config.whatsapp_rt}
              onChange={(e) => setConfig({ ...config, whatsapp_rt: e.target.value })}
            />
          </div>
          <p className="text-xs text-white/40 mt-1">
            Menerima notifikasi darurat warga & pemberitahuan permohonan surat baru.
          </p>
        </div>

        {/* Nomor WA Pos Satpam */}
        <div>
          <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-1.5">
            Nomor WhatsApp Pos Satpam / Keamanan:
          </label>
          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              className="glass-input w-full pl-12 pr-4 py-3 rounded-xl text-sm"
              placeholder="0812xxxxxxxx / 62812xxxxxxxx"
              value={config.whatsapp_satpam}
              onChange={(e) => setConfig({ ...config, whatsapp_satpam: e.target.value })}
            />
          </div>
          <p className="text-xs text-white/40 mt-1">
            Target utama pengiriman SOS dari Panic Button warga.
          </p>
        </div>

        {/* Fonnte API Token (Opsional) */}
        <div>
          <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-1.5">
            Token WhatsApp Gateway Fonnte (Opsional untuk Auto-Send Background):
          </label>
          <div className="relative">
            <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="password"
              className="glass-input w-full pl-12 pr-4 py-3 rounded-xl text-sm"
              placeholder="Masukkan token Fonnte (kosongkan jika pakai Direct WhatsApp wa.me)"
              value={config.fonnte_token}
              onChange={(e) => setConfig({ ...config, fonnte_token: e.target.value })}
            />
          </div>
          <p className="text-xs text-white/40 mt-1">
            Jika token diisi, pesan akan otomatis terkirim dari server tanpa perlu buka aplikasi WhatsApp.
          </p>
        </div>

        {saved && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <CheckCircle className="w-4 h-4" />
            Pengaturan WhatsApp berhasil disimpan!
          </div>
        )}

        <div className="flex items-center gap-3 pt-3 flex-wrap">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {loading ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>

          <a
            href={testWaLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-all"
          >
            <Send className="w-4 h-4 text-emerald-400" />
            Uji Coba Kirim WA
          </a>
        </div>
      </form>
    </GlassCard>
  );
}

