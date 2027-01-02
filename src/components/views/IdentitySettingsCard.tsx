"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Upload,
  CheckCircle,
  Save,
  Eye,
  Trash2,
  FileText,
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import {
  AppIdentity,
  DEFAULT_IDENTITY,
  formatKopPemerintah,
  formatKopWilayah,
} from "@/lib/identity-types";

function compressImageToDataUrl(
  file: File,
  maxSize: number,
  onDone: (dataUrl: string) => void
) {
  if (!file.type.startsWith("image/")) {
    alert("Harap pilih berkas gambar (PNG, JPG, SVG, atau WEBP)");
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        }
      } else if (height > maxSize) {
        width = Math.round((width * maxSize) / height);
        height = maxSize;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        onDone(canvas.toDataURL("image/png", 0.9));
      }
    };
    img.src = event.target?.result as string;
  };
  reader.readAsDataURL(file);
}

export default function IdentitySettingsCard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const kopFileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState<AppIdentity>({ ...DEFAULT_IDENTITY });

  useEffect(() => {
    fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data === "object") {
          setForm({
            rt_name: data.rt_name || DEFAULT_IDENTITY.rt_name,
            rw_name: data.rw_name || DEFAULT_IDENTITY.rw_name,
            wilayah_name: data.wilayah_name !== undefined ? data.wilayah_name : DEFAULT_IDENTITY.wilayah_name,
            kecamatan: data.kecamatan !== undefined ? data.kecamatan : "",
            kota_kabupaten: data.kota_kabupaten !== undefined ? data.kota_kabupaten : DEFAULT_IDENTITY.kota_kabupaten,
            kodepos: data.kodepos !== undefined ? data.kodepos : "",
            app_title: data.app_title || DEFAULT_IDENTITY.app_title,
            logo_url: data.logo_url || DEFAULT_IDENTITY.logo_url,
            kop_logo_url: data.kop_logo_url !== undefined ? data.kop_logo_url : "",
          });
        }
      })
      .catch((err) => console.error("Gagal memuat identitas RT:", err))
      .finally(() => setLoading(false));
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImageToDataUrl(file, 400, (dataUrl) => {
      setForm((prev) => ({ ...prev, logo_url: dataUrl }));
    });
    e.target.value = "";
  };

  const handleKopLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImageToDataUrl(file, 400, (dataUrl) => {
      setForm((prev) => ({ ...prev, kop_logo_url: dataUrl }));
    });
    e.target.value = "";
  };

  const handleRemoveKopLogo = () => {
    setForm((prev) => ({ ...prev, kop_logo_url: "" }));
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

      const result = await res.json();
      if (!res.ok) throw new Error(result?.error || "Gagal menyimpan identitas");

      const savedData: AppIdentity = result?.data || form;
      setForm(savedData);
      setSuccess(true);
      window.dispatchEvent(new CustomEvent("identity-updated", { detail: savedData }));
      try {
        localStorage.setItem("identity-updated-at", String(Date.now()));
      } catch {}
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

  const kopPemerintah = formatKopPemerintah(form.kota_kabupaten);
  const kopWilayah = formatKopWilayah(form.wilayah_name, form.kecamatan);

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
            Ubah identitas wilayah dan logo yang tampil di layar login, sidebar menu, serta seluruh dokumen layanan surat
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Wilayah / Kelurahan */}
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                Nama Wilayah / Kelurahan / Desa
              </label>
              <input
                type="text"
                placeholder="Contoh: Margahayu"
                value={form.wilayah_name}
                onChange={(e) => setForm({ ...form, wilayah_name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none transition-all"
              />
            </div>

            {/* Kecamatan */}
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                Kecamatan
              </label>
              <input
                type="text"
                placeholder="Contoh: Serang Baru"
                value={form.kecamatan}
                onChange={(e) => setForm({ ...form, kecamatan: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Kota / Kabupaten */}
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                Kota / Kabupaten
              </label>
              <input
                type="text"
                placeholder="Contoh: Kota Bekasi"
                value={form.kota_kabupaten}
                onChange={(e) => setForm({ ...form, kota_kabupaten: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none transition-all"
              />
            </div>

            {/* Kodepos */}
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">
                Kodepos
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="Kosongkan jika tidak ditampilkan"
                value={form.kodepos}
                onChange={(e) => setForm({ ...form, kodepos: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-blue-500 text-sm font-semibold text-white outline-none transition-all"
              />
            </div>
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

          {/* Upload Logo Aplikasi */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-white/80 mb-2">
              File Logo Aplikasi (Icon/Lambang RT)
            </label>

            <div className="flex flex-wrap items-center gap-3">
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

          {/* Upload Logo Kop Surat */}
          <div className="pt-2 border-t border-white/10">
            <label className="block text-xs font-semibold text-white/80 mb-2">
              Logo Kop Surat (Layanan Surat)
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => kopFileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {form.kop_logo_url ? "Ganti Logo Kop Surat" : "Upload Logo Kop Surat"}
              </button>

              {form.kop_logo_url ? (
                <div className="flex items-center gap-2">
                  <img
                    src={form.kop_logo_url}
                    alt="Logo Kop Surat"
                    className="h-9 w-auto rounded bg-white p-0.5 object-contain border border-white/20"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveKopLogo}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-semibold transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Hapus Logo Kop
                  </button>
                </div>
              ) : (
                <span className="text-xs text-white/40">
                  Default tanpa logo (muncul di kop surat bila diupload)
                </span>
              )}
            </div>

            <input
              ref={kopFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleKopLogoUpload}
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

        {/* KOLOM KANAN: LIVE PREVIEW TAMPILAN AWAL & KOP SURAT */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Preview Login */}
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-white/10 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
              <span className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                Pratinjau Layar Awal (Login)
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Live Real-Time
              </span>
            </div>

            <div className="relative py-7 px-4 rounded-xl bg-slate-950 flex flex-col items-center justify-center text-center border border-white/10 shadow-inner">
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-10 overflow-hidden">
                <img
                  src={form.logo_url}
                  alt=""
                  className="w-44 h-44 object-contain grayscale brightness-200 blur-[0.5px]"
                />
              </div>

              <div className="relative z-10 w-20 h-20 mb-3 rounded-full border-2 border-white/20 shadow-[0_0_30px_rgba(59,130,246,0.3)] overflow-hidden bg-black/40 flex items-center justify-center p-1">
                <img
                  src={form.logo_url}
                  alt="Logo Preview"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>

              <div className="relative z-10">
                <h4 className="text-lg font-black tracking-widest uppercase text-white">
                  {form.app_title.slice(0, 5)}
                  <span className="text-blue-400">{form.app_title.slice(5) || "RT"}</span>
                </h4>
                <p className="text-[10px] text-white/60 font-bold tracking-wider mt-1 uppercase">
                  {form.rt_name} {form.rw_name} {form.wilayah_name}
                </p>
              </div>
            </div>
          </div>

          {/* Preview Kop Surat */}
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-white/10">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
              <span className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                Pratinjau Kop Surat
              </span>
              <span className="text-[10px] text-indigo-300 font-semibold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                {form.kop_logo_url ? "Dengan Logo" : "Tanpa Logo"}
              </span>
            </div>

            <div className="bg-white text-black rounded-xl p-4 shadow-inner font-serif">
              <div className="flex items-center gap-3 border-b-2 border-blue-400 pb-2.5">
                {form.kop_logo_url && (
                  <img
                    src={form.kop_logo_url}
                    alt="Preview Logo Kop"
                    className="h-12 w-12 object-contain shrink-0"
                  />
                )}
                <div className="flex-1 text-center font-bold text-[10px] sm:text-[11px] leading-snug uppercase">
                  {kopPemerintah && <p>{kopPemerintah}</p>}
                  <p>
                    {form.rt_name} {form.rw_name}
                  </p>
                  {kopWilayah && <p>{kopWilayah}</p>}
                  {form.kodepos.trim() && <p>{form.kodepos.trim()}</p>}
                </div>
                {form.kop_logo_url && <div className="w-12 shrink-0" />}
              </div>
            </div>

            <p className="text-[11px] text-white/40 text-center mt-2.5">
              Setiap perubahan identitas akan langsung diterapkan pada seluruh halaman dan dokumen layanan surat.
            </p>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

