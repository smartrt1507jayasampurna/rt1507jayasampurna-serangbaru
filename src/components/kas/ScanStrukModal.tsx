"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Upload,
  X,
  CheckCircle,
  AlertCircle,
  FileText,
  RotateCw,
  Sparkles,
  Receipt,
  Eye,
  Loader2,
} from "lucide-react";
import { parseReceiptText, ParsedReceipt } from "@/lib/receipt-parser";

interface ScanStrukModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newRecord: any) => void;
}

export default function ScanStrukModal({ isOpen, onClose, onSuccess }: ScanStrukModalProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState("");
  const [showRawText, setShowRawText] = useState(false);
  const [rawText, setRawText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Form hasil ekstraksi
  const [form, setForm] = useState({
    tanggal: new Date().toISOString().split("T")[0],
    keterangan: "",
    tipe: "pengeluaran",
    jumlah: "",
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Matikan kamera saat modal ditutup
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      resetState();
    }
  }, [isOpen]);

  const resetState = () => {
    setImageSrc(null);
    setIsCameraActive(false);
    setIsScanning(false);
    setScanProgress(0);
    setScanStatus("");
    setRawText("");
    setShowRawText(false);
    setForm({
      tanggal: new Date().toISOString().split("T")[0],
      keterangan: "",
      tipe: "pengeluaran",
      jumlah: "",
    });
  };

  // 1. Mengaktifkan Kamera Live
  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Gagal membuka kamera langsung:", err);
      // Fallback ke input kamera native HP
      if (cameraInputRef.current) {
        cameraInputRef.current.click();
      }
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCameraActive(false);
  };

  // Jepret foto dari kamera live
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 1280;
    canvas.height = videoRef.current.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    stopCamera();
    setImageSrc(dataUrl);
    processOCR(dataUrl);
  };

  // Handle upload berkas foto
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setImageSrc(dataUrl);
      processOCR(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  // 2. Eksekusi OCR dengan Tesseract.js
  const processOCR = async (base64Img: string) => {
    setIsScanning(true);
    setScanProgress(10);
    setScanStatus("Menyiapkan mesin pemindai OCR...");

    try {
      const { createWorker } = await import("tesseract.js");
      setScanProgress(25);
      setScanStatus("Memuat bahasa & model karakter...");

      const worker = await createWorker("ind+eng", 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            const p = Math.round(25 + m.progress * 65);
            setScanProgress(p);
            setScanStatus(`Memindai teks nota... ${Math.round(m.progress * 100)}%`);
          }
        },
      });

      setScanStatus("Menganalisis teks & nominal struk...");
      const ret = await worker.recognize(base64Img);
      await worker.terminate();

      setScanProgress(95);
      setScanStatus("Mengekstrak tanggal dan total pengeluaran...");

      const parsed: ParsedReceipt = parseReceiptText(ret.data.text);
      setRawText(ret.data.text);

      setForm({
        tanggal: parsed.tanggal,
        keterangan: parsed.keterangan,
        tipe: "pengeluaran",
        jumlah: parsed.total > 0 ? String(parsed.total) : "",
      });

      setScanProgress(100);
      setScanStatus("Pemindaian selesai!");
    } catch (err: any) {
      console.error("OCR Error:", err);
      setScanStatus("Gagal memindai otomatis. Anda tetap dapat mengisi data secara manual.");
    } finally {
      setIsScanning(false);
    }
  };

  // 3. Simpan Transaksi Pengeluaran ke Kas RT
  const handleSave = async () => {
    if (!form.tanggal || !form.jumlah) {
      alert("Tanggal dan Jumlah nominal pengeluaran wajib diisi!");
      return;
    }

    const nominal = parseFloat(form.jumlah);
    if (isNaN(nominal) || nominal <= 0) {
      alert("Nominal jumlah pengeluaran tidak valid!");
      return;
    }

    const ymd = /^\d{4}-\d{2}-\d{2}$/.test(form.tanggal)
      ? form.tanggal
      : new Date(form.tanggal).toISOString().split("T")[0];
    const parsedDate = new Date(`${ymd}T12:00:00.000Z`);
    if (isNaN(parsedDate.getTime())) {
      alert("Tanggal pengeluaran tidak valid!");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/kas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal: parsedDate.toISOString(),
          keterangan: form.keterangan || "Pengeluaran Struk Belanja",
          tipe: "pengeluaran",
          jumlah: nominal,
          buktiFoto: imageSrc, // Simpan bukti foto nota
        }),
      });

      if (!res.ok) {
        throw new Error("Gagal menyimpan ke database");
      }

      const created = await res.json();
      onSuccess(created);
      onClose();
    } catch (e: any) {
      alert("Terjadi kesalahan saat menyimpan transaksi: " + e.message);
    } finally {
      setIsSaving(false);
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
          className="relative w-full max-w-2xl bg-slate-900 border border-violet-500/30 rounded-3xl shadow-2xl p-5 sm:p-7 text-white my-auto max-h-[92vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg shadow-violet-600/30">
                <Receipt className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                  Scan & Foto Struk Pembelian
                  <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-md bg-violet-500/20 text-violet-300 border border-violet-500/30">
                    Auto OCR
                  </span>
                </h3>
                <p className="text-xs text-white/60">
                  Foto atau upload struk, otomatis masuk ke catatan Pengeluaran Kas RT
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

          <div className="overflow-y-auto py-4 space-y-5 flex-1 pr-1">
            {/* Bagian Input Foto: Kamera atau Upload */}
            {!imageSrc && !isCameraActive && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Opsi 1: Buka Kamera */}
                <button
                  type="button"
                  onClick={startCamera}
                  className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-violet-500/40 hover:border-violet-400 bg-violet-950/20 hover:bg-violet-950/40 transition-all group"
                >
                  <div className="p-4 rounded-2xl bg-violet-600/20 group-hover:bg-violet-600/30 text-violet-400 mb-3 transition-all group-hover:scale-110 shadow-inner">
                    <Camera className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-sm text-white">Ambil Foto Struk</span>
                  <span className="text-xs text-white/50 mt-1 text-center">
                    Gunakan kamera HP / laptop untuk foto langsung
                  </span>
                </button>

                {/* Opsi 2: Upload File / Galeri */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-blue-500/40 hover:border-blue-400 bg-blue-950/20 hover:bg-blue-950/40 transition-all group"
                >
                  <div className="p-4 rounded-2xl bg-blue-600/20 group-hover:bg-blue-600/30 text-blue-400 mb-3 transition-all group-hover:scale-110 shadow-inner">
                    <Upload className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-sm text-white">Pilih dari Galeri</span>
                  <span className="text-xs text-white/50 mt-1 text-center">
                    Upload file foto JPG, PNG, atau WEBP
                  </span>
                </button>

                {/* Hidden File Inputs */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            )}

            {/* Viewfinder Kamera Langsung */}
            {isCameraActive && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video sm:aspect-[4/3] flex flex-col items-center justify-center border border-white/20 shadow-2xl">
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  className="w-full h-full object-cover"
                />

                {/* Overlay Bingkai Scan */}
                <div className="absolute inset-8 border-2 border-dashed border-violet-400/70 rounded-2xl pointer-events-none flex items-center justify-center">
                  <span className="bg-black/60 px-3 py-1 rounded-full text-[11px] text-violet-300 font-semibold backdrop-blur-sm">
                    Posisikan struk belanja di dalam kotak ini
                  </span>
                </div>

                {/* Tombol Jepret */}
                <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-bold transition-all text-white backdrop-blur-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-black text-sm text-white shadow-xl shadow-violet-600/50 active:scale-95 transition-all"
                  >
                    <Camera className="w-5 h-5" />
                    Jepret Foto Struk
                  </button>
                </div>
              </div>
            )}

            {/* Preview Foto yang Terpilih + Proses Scanning */}
            {imageSrc && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden border border-white/20 shrink-0 bg-black">
                    <img src={imageSrc} alt="Preview Struk" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 space-y-2 w-full text-center sm:text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white/70">Foto Struk Terpilih</span>
                      <button
                        type="button"
                        onClick={() => {
                          setImageSrc(null);
                          setScanStatus("");
                        }}
                        className="text-xs text-violet-400 hover:text-violet-300 font-bold flex items-center gap-1"
                      >
                        <RotateCw className="w-3.5 h-3.5" /> Ganti Foto
                      </button>
                    </div>

                    {/* Status Scanning / Progress */}
                    {isScanning ? (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-violet-300 flex items-center gap-1.5 font-bold">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            {scanStatus}
                          </span>
                          <span className="font-black text-violet-400">{scanProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-white/10">
                          <motion.div
                            className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full rounded-full"
                            style={{ width: `${scanProgress}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5 justify-center sm:justify-start">
                        <CheckCircle className="w-4 h-4" />
                        Teks struk berhasil dipindai dan dimasukkan ke form di bawah!
                      </p>
                    )}
                  </div>
                </div>

                {/* Form Input Hasil Ekstraksi Otomatis */}
                <div className="space-y-3.5 bg-slate-950/40 p-4 sm:p-5 rounded-2xl border border-white/10">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <span className="text-xs font-bold text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Hasil Deteksi Otomatis
                    </span>
                    <span className="text-[11px] text-white/50 italic">
                      Dapat diedit jika perlu koreksi
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Tanggal (mendukung Backdate tahun sebelumnya) */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-white/70">
                          Tanggal Pengeluaran
                        </label>
                        {(() => {
                          const y = parseInt((form.tanggal || "").slice(0, 4), 10);
                          return y && y < new Date().getFullYear() ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold">
                              Backdate {y}
                            </span>
                          ) : null;
                        })()}
                      </div>
                      <input
                        type="date"
                        value={form.tanggal}
                        onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-violet-500 text-sm font-semibold text-white outline-none transition-all"
                      />
                    </div>

                    {/* Tipe Transaksi (Terkunci Pengeluaran) */}
                    <div>
                      <label className="block text-xs font-semibold text-white/70 mb-1.5">
                        Tipe Transaksi
                      </label>
                      <div className="px-4 py-2.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 font-black text-sm flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                        Pengeluaran Kas RT
                      </div>
                    </div>
                  </div>

                  {/* Keterangan / Keperluan */}
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1.5">
                      Keterangan / Keperluan Belanja
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Pembelian Semen & Pasir Kerja Bakti (TB. Makmur)"
                      value={form.keterangan}
                      onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-violet-500 text-sm font-semibold text-white outline-none transition-all"
                    />
                  </div>

                  {/* Nominal Total */}
                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1.5 flex items-center justify-between">
                      <span>Total Nominal Pengeluaran (Rp)</span>
                      {form.jumlah && !isNaN(parseFloat(form.jumlah)) && (
                        <span className="text-emerald-400 font-bold">
                          Rp {parseFloat(form.jumlah).toLocaleString("id-ID")}
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-white/50">
                        Rp
                      </span>
                      <input
                        type="number"
                        placeholder="Contoh: 150000"
                        value={form.jumlah}
                        onChange={(e) => setForm({ ...form, jumlah: e.target.value })}
                        className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-emerald-500/40 focus:border-emerald-400 text-base font-black text-emerald-300 outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Toggle Lihat Raw Text OCR */}
                  {rawText && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setShowRawText(!showRawText)}
                        className="text-[11px] text-white/50 hover:text-white/80 flex items-center gap-1 transition-colors"
                      >
                        <FileText className="w-3 h-3" />
                        {showRawText ? "Sembunyikan teks scan asli" : "Lihat teks scan asli dari struk"}
                      </button>
                      {showRawText && (
                        <pre className="mt-2 p-2.5 rounded-xl bg-black/60 border border-white/10 text-[10px] text-white/70 max-h-28 overflow-y-auto whitespace-pre-wrap font-mono">
                          {rawText}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-sm font-bold text-white transition-all disabled:opacity-50"
            >
              Batal
            </button>

            {imageSrc && (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || isScanning || !form.jumlah}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 font-black text-sm text-white shadow-xl shadow-emerald-950/40 disabled:opacity-50 transition-all active:scale-95"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyimpan ke Kas...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Simpan ke Pengeluaran Kas
                  </>
                )}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

