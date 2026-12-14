"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Upload,
  CheckCircle,
  RotateCcw,
  Sparkles,
  Save,
  Image as ImageIcon,
  Shield,
  Eye,
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

export default function IdentitySettingsCard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    rt_name: "RT 04",
    rw_name: "RW 016",
    wilayah_name: "MARGAHAYU",
    app_title: "SMART RT",
    logo_url: "/images/logo-rt.png",
  });

  useEffect(() => {
    fetch("/api/settings/identity")
      .then((res) => res.json())
      .then((data) => {
        if (data) {
          setForm({
            rt_name: data.rt_name || "RT 04",
            rw_name: data.rw_name || "RW 016",
            wilayah_name: data.wilayah_name || "MARGAHAYU",
            app_title: data.app_title || "SMART RT",
            logo_url: data.logo_url || "/images/logo-rt.png",
          });
        }
      })
      .catch((err) => console.error("Gagal memuat identitas RT:", err))
      .finally(() => setLoading(false));
  }, []);

  // Handle Upload Logo Gambar & Kompresi Otomatis
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Harap pilih berkas gambar (PNG, JPG, SVG, atau WEBP)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Kompresi ke resolusi optimal logo (maks 400x400)
        const canvas = document.createElement("canvas");
        const maxSize = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/png", 0.9);
          setForm((prev) => ({ ...prev, logo_url: dataUrl }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    setForm((prev) => ({ ...prev, logo_url: "/images/logo-rt.png" }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch("/api/settings/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) throw new Error("Gagal menyimpan identitas");

      setSuccess(true);
      window.dispatchEvent(new Event("identity-updated"));
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      alert("Terjadi kesalahan: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <GlassCard className="p-8 text-center text-white/50">
        <Building2 className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-400" />
        <p className="text-sm">Memuat pengaturan identitas wilayah...</p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/10 gap-2 mb-6">
        <div>
          <h3 className="text-lg sm:text-xl font-bold flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Building2 className="w-5 h-5" />
            </span>
            Pengaturan Identitas RT, RW & Logo Aplikasi
          </h3>
          <p className="text-xs text-white/60 mt-1">
            Ubah nama RT, RW, kelurahan, dan logo yang tampil di layar awal (login) serta sidebar menu
          </p>
        </div>

        {success && (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold animate-fade-in self-start sm:self-auto">
            <CheckCircle className="w-4 h-4" />
            Perubahan Berhasil Disimpan!
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* KOLOM KIRI: FORM PENGATURAN IDENTITAS */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Nama RT */}
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                Nama / Nomor RT <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: RT 04"
                value={form.rt_name}
                onChange={(e) => setForm({ ...form, rt_name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none transition-all"
              />
            </div>

            {/* Nama RW */}
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                Nama / Nomor RW <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: RW 016"
                value={form.rw_name}
                onChange={(e) => setForm({ ...form, rw_name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none transition-all"
              />
            </div>
          </div>

          {/* Wilayah / Kelurahan */}
          <div>
            <label className="block text-xs font-semibold text-white/80 mb-1.5">
              Nama Wilayah / Kelurahan / Desa
            </label>
            <input
              type="text"
              placeholder="Contoh: Margahayu, Bekasi Timur"
              value={form.wilayah_name}
              onChange={(e) => setForm({ ...form, wilayah_name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none transition-all"
            />
          </div>

          {/* Judul Aplikasi */}
          <div>
            <label className="block text-xs font-semibold text-white/80 mb-1.5">
              Judul Utama Aplikasi
            </label>
            <input
              type="text"
              placeholder="Contoh: SMART RT"
              value={form.app_title}
              onChange={(e) => setForm({ ...form, app_title: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-bold text-white outline-none transition-all"
            />
          </div>

          {/* Ganti / Upload Logo */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-white/80 mb-2 flex items-center justify-between">
              <span>File Logo Aplikasi (Icon/Lambang RT)</span>
              {form.logo_url !== "/images/logo-rt.png" && (
                <button
                  type="button"
                  onClick={handleResetLogo}
                  className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold"
                >
                  <RotateCcw className="w-3 h-3" /> Kembalikan Logo Default
                </button>
              )}
            </label>

            {/* Pilihan Preset Cepat Logo RT */}
            <div className="flex flex-wrap gap-2.5 mb-3">
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, logo_url: "/images/logo-rt11.jpg", rt_name: "RT 11", rw_name: "RW 16", wilayah_name: "Margahayu Bekasi" }))}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  form.logo_url === "/images/logo-rt11.jpg"
                    ? "bg-emerald-600/30 border-emerald-500/60 text-emerald-300 shadow-sm"
                    : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                }`}
              >
                <img src="/images/logo-rt11.jpg" alt="RT 11" className="w-5 h-5 rounded-full object-cover" />
                Pilih Logo RT 11 RW 16
              </button>

              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, logo_url: "/images/logo-rt.png", rt_name: "RT 04", rw_name: "RW 016", wilayah_name: "MARGAHAYU" }))}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  form.logo_url === "/images/logo-rt.png"
                    ? "bg-blue-600/30 border-blue-500/60 text-blue-300 shadow-sm"
                    : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                }`}
              >
                <img src="/images/logo-rt.png" alt="RT 04" className="w-5 h-5 rounded-full object-cover" />
                Pilih Logo RT 04 RW 16
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload / Ganti Logo Baru
              </button>
              <span className="text-xs text-white/40">Mendukung format PNG, JPG, SVG, WEBP</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
          </div>

          <div className="pt-3">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-black text-sm text-white shadow-xl shadow-blue-950/40 disabled:opacity-50 transition-all active:scale-95"
            >
              <Save className="w-4 h-4" />
              {saving ? "Menyimpan Perubahan..." : "Simpan Identitas & Logo"}
            </button>
          </div>
        </form>

        {/* KOLOM KANAN: LIVE PREVIEW TAMPILAN AWAL */}
        <div className="lg:col-span-5 flex flex-col justify-between p-5 rounded-2xl bg-slate-950/60 border border-white/10 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-blue-400" />
              Pratinjau Layar Awal (Login)
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              Live Real-Time
            </span>
          </div>

          {/* Mockup Mini Screen */}
          <div className="relative py-8 px-4 rounded-xl bg-slate-950 flex flex-col items-center justify-center text-center border border-white/10 shadow-inner">
            {/* Watermark Logo Samar */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-10 overflow-hidden">
              <img
                src={form.logo_url}
                alt=""
                className="w-48 h-48 object-contain grayscale brightness-200 blur-[0.5px]"
              />
            </div>

            {/* Glowing Logo Circle */}
            <div className="relative z-10 w-24 h-24 mb-3 rounded-full border-2 border-white/20 shadow-[0_0_30px_rgba(59,130,246,0.3)] overflow-hidden bg-black/40 flex items-center justify-center p-1">
              <img
                src={form.logo_url}
                alt="Logo Preview"
                className="w-full h-full object-cover rounded-full"
              />
            </div>

            {/* Title & Subtitle */}
            <div className="relative z-10">
              <h4 className="text-xl font-black tracking-widest uppercase text-white">
                {form.app_title.slice(0, 5)}
                <span className="text-blue-400">{form.app_title.slice(5) || "RT"}</span>
              </h4>
              <p className="text-[10px] text-white/60 font-bold tracking-wider mt-1 uppercase">
                {form.rt_name} {form.rw_name} {form.wilayah_name}
              </p>
            </div>

            {/* Mini Dummy Login Input */}
            <div className="relative z-10 w-full max-w-[200px] mt-4 space-y-1.5 opacity-60 pointer-events-none">
              <div className="h-6 rounded-md bg-white/10 w-full" />
              <div className="h-6 rounded-md bg-white/10 w-full" />
              <div className="h-6 rounded-md bg-blue-600 w-full" />
            </div>
          </div>

          <p className="text-[11px] text-white/40 text-center mt-3">
            Tampilan di atas adalah simulasi tepat bagaimana logo dan nama wilayah Anda akan muncul di layar pengunjung/warga.
          </p>
        </div>
      </div>
    </GlassCard>
  );
}

