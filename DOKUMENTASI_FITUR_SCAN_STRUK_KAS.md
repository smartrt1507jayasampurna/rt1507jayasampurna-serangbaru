# Dokumentasi Fitur: Scan & Foto Struk Pembelian Otomatis ke Kas RT (OCR)
**SMART RT Next.js Application**

Dokumen ini memuat arsitektur lengkap, skema basis data, dan seluruh kode sumber (source code) implementasi fitur pemindaian foto struk belanja otomatis masuk ke pengeluaran Kas RT menggunakan teknologi *Optical Character Recognition* (OCR).

---

## Daftar Isi
1. [Gambaran Fitur & Alur Kerja](#1-gambaran-fitur--alur-kerja)
2. [Perubahan Skema Basis Data (Prisma & Turso)](#2-perubahan-skema-basis-data-prisma--turso)
3. [Utilitas Ekstraksi Struk OCR (`src/lib/receipt-parser.ts`)](#3-utilitas-ekstraksi-struk-ocr-srclibreceipt-parserts)
4. [Komponen Modal Scan Struk (`src/components/kas/ScanStrukModal.tsx`)](#4-komponen-modal-scan-struk-srccomponentskasscanstrukmodaltsx)
5. [Integrasi Halaman Kas RT (`src/components/views/KasView.tsx`)](#5-integrasi-halaman-kas-rt-srccomponentsviewskasviewtsx)
6. [API Endpoints Kas RT (`src/app/api/kas/route.ts`)](#6-api-endpoints-kas-rt-srcappapikasroutets)

---

## 1. Gambaran Fitur & Alur Kerja
Fitur ini mempermudah bendahara dan pengurus RT dalam mencatat setiap pengeluaran fisik (belanja material kerja bakti, konsumsi rapat, perlengkapan pos satpam, dll.) secara otomatis:
1. **Pilihan Input Fleksibel:**
   - **Kamera Langsung:** Viewfinder kamera live (mendukung kamera belakang smartphone dengan `facingMode: environment`).
   - **Upload Galeri:** Memilih file foto struk/nota belanja dari penyimpanan perangkat (format JPG, PNG, WEBP).
2. **Pemindaian Otomatis (OCR):**
   - Menggunakan mesin *Tesseract.js* untuk membaca teks di dalam gambar struk belanja tanpa memerlukan API pihak ketiga berbayar.
   - Parsing otomatis mendeteksi:
     - **Tanggal Belanja:** Mendeteksi format tanggal umum Indonesia (`DD/MM/YYYY`, `DD-MM-YYYY`, `YYYY-MM-DD`, atau teks nama bulan).
     - **Nama Toko / Keperluan:** Mendeteksi baris nama toko di bagian atas struk.
     - **Total Pengeluaran (Rp):** Mendeteksi kata kunci seperti `TOTAL`, `GRAND TOTAL`, `JUMLAH`, `TUNAI`, atau nominal harga terbesar.
3. **Konfirmasi & Koreksi:**
   - Form otomatis terisi dan terkunci sebagai **Pengeluaran**. Pengurus dapat mereview atau mengoreksi angka bila foto struk buram.
4. **Arsip Nota Digital:**
   - Foto nota disimpan sebagai bukti transaksi (`buktiFoto`).
   - Pada tabel transaksi Kas RT, terdapat tombol interaktif **[ 🧾 Lihat Nota ]** untuk melihat kembali foto struk asli kapan saja.

---

## 2. Perubahan Skema Basis Data (Prisma & Turso)

Pada model `KasRT`, ditambahkan field opsional `buktiFoto`:
```prisma
model KasRT {
  id         String   @id @default(cuid())
  tanggal    DateTime
  keterangan String
  tipe       String
  jumlah     Float
  buktiFoto  String?
  createdAt  DateTime @default(now())
}
```

### Eksekusi Migrasi SQL (Turso LibSQL / SQLite):
```sql
ALTER TABLE KasRT ADD COLUMN buktiFoto TEXT;
```

---

## 3. Utilitas Ekstraksi Struk OCR (`src/lib/receipt-parser.ts`)

```typescript
/**
 * Utilitas Parser Teks Struk Pembelian (OCR)
 * Mengekstrak Tanggal, Keterangan / Nama Toko, dan Total Belanja secara cerdas
 */

export interface ParsedReceipt {
  tanggal: string; // format YYYY-MM-DD
  keterangan: string;
  total: number;
  rawText: string;
  confidence: number;
}

const BULAN_INDO: Record<string, string> = {
  jan: "01", januari: "01",
  feb: "02", februari: "02",
  mar: "03", maret: "03",
  apr: "04", april: "04",
  mei: "05",
  jun: "06", juni: "06",
  jul: "07", juli: "07",
  agu: "08", agustus: "08",
  sep: "09", september: "09",
  okt: "10", oktober: "10",
  nov: "11", november: "11",
  des: "12", desember: "12",
};

export function parseReceiptText(text: string): ParsedReceipt {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const todayStr = new Date().toISOString().split("T")[0];
  let detectedDate = todayStr;
  let detectedKeterangan = "";
  let detectedTotal = 0;

  // 1. Deteksi Tanggal
  const dateRegex = /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})\b/;
  const isoDateRegex = /\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/;
  const textualDateRegex = /\b(\d{1,2})\s+([a-zA-Z]{3,9})\s+(\d{4})\b/i;

  for (const line of lines) {
    const textMatch = line.match(textualDateRegex);
    if (textMatch) {
      const day = textMatch[1].padStart(2, "0");
      const monthKey = textMatch[2].toLowerCase();
      const year = textMatch[3];
      const monthNum = BULAN_INDO[monthKey];
      if (monthNum) {
        detectedDate = `${year}-${monthNum}-${day}`;
        break;
      }
    }

    const isoMatch = line.match(isoDateRegex);
    if (isoMatch) {
      const year = isoMatch[1];
      const month = isoMatch[2].padStart(2, "0");
      const day = isoMatch[3].padStart(2, "0");
      detectedDate = `${year}-${month}-${day}`;
      break;
    }

    const match = line.match(dateRegex);
    if (match) {
      const p1 = parseInt(match[1], 10);
      const p2 = parseInt(match[2], 10);
      let year = match[3];
      if (year.length === 2) year = `20${year}`;

      let day = p1;
      let month = p2;
      if (month > 12 && day <= 12) {
        const temp = day;
        day = month;
        month = temp;
      }

      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        detectedDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        break;
      }
    }
  }

  // 2. Deteksi Total Nominal Belanja (Pengeluaran)
  const totalKeywords = [
    "grand total", "total akhir", "total bayar", "total belanja",
    "total tagihan", "total", "tot", "jumlah bayar", "jumlah total",
    "jumlah", "tunai", "cash", "subtotal", "sub total", "netto", "amount",
  ];

  const cleanNumber = (str: string): number => {
    let s = str.replace(/rp/gi, "").trim();
    s = s.replace(/[,.]00$/, "");
    s = s.replace(/[^0-9]/g, "");
    return parseInt(s, 10) || 0;
  };

  let maxFoundWithKeyword = 0;
  const allNumbersFound: number[] = [];

  for (const line of lines) {
    const lower = line.toLowerCase();
    const hasKeyword = totalKeywords.some((kw) => lower.includes(kw));

    const numberMatches = line.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d{3,9})/gi);
    if (numberMatches) {
      for (const numStr of numberMatches) {
        const val = cleanNumber(numStr);
        if (val >= 500 && val < 50000000) {
          allNumbersFound.push(val);
          if (hasKeyword && val > maxFoundWithKeyword) {
            maxFoundWithKeyword = val;
          }
        }
      }
    }
  }

  if (maxFoundWithKeyword > 0) {
    detectedTotal = maxFoundWithKeyword;
  } else if (allNumbersFound.length > 0) {
    detectedTotal = Math.max(...allNumbersFound);
  }

  // 3. Deteksi Keterangan / Nama Toko
  const candidateNames: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const l = lines[i];
    if (!l.match(/^(?:no|tgl|tanggal|telp|hp|\d)/i) && l.length > 3) {
      candidateNames.push(l);
    }
  }

  if (candidateNames.length > 0) {
    detectedKeterangan = `Struk: ${candidateNames[0]}`;
  } else {
    detectedKeterangan = "Pengeluaran Operasional / Belanja RT";
  }

  return {
    tanggal: detectedDate,
    keterangan: detectedKeterangan,
    total: detectedTotal,
    rawText: text,
    confidence: detectedTotal > 0 ? 0.85 : 0.5,
  };
}
```

---

## 4. Komponen Modal Scan Struk (`src/components/kas/ScanStrukModal.tsx`)

```typescript
"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera, Upload, X, CheckCircle, FileText, RotateCw,
  Sparkles, Receipt, Loader2,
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

    setIsSaving(true);
    try {
      const res = await fetch("/api/kas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal: new Date(form.tanggal).toISOString(),
          keterangan: form.keterangan || "Pengeluaran Struk Belanja",
          tipe: "pengeluaran",
          jumlah: nominal,
          buktiFoto: imageSrc,
        }),
      });

      if (!res.ok) throw new Error("Gagal menyimpan ke database");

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
            {!imageSrc && !isCameraActive && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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

                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" />
              </div>
            )}

            {isCameraActive && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video sm:aspect-[4/3] flex flex-col items-center justify-center border border-white/20 shadow-2xl">
                <video ref={videoRef} playsInline autoPlay muted className="w-full h-full object-cover" />
                <div className="absolute inset-8 border-2 border-dashed border-violet-400/70 rounded-2xl pointer-events-none flex items-center justify-center">
                  <span className="bg-black/60 px-3 py-1 rounded-full text-[11px] text-violet-300 font-semibold backdrop-blur-sm">
                    Posisikan struk belanja di dalam kotak ini
                  </span>
                </div>
                <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-4">
                  <button type="button" onClick={stopCamera} className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-bold text-white">
                    Batal
                  </button>
                  <button type="button" onClick={capturePhoto} className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 font-black text-sm text-white shadow-xl shadow-violet-600/50">
                    <Camera className="w-5 h-5" /> Jepret Foto Struk
                  </button>
                </div>
              </div>
            )}

            {imageSrc && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden border border-white/20 shrink-0 bg-black">
                    <img src={imageSrc} alt="Preview Struk" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 space-y-2 w-full text-center sm:text-left">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white/70">Foto Struk Terpilih</span>
                      <button type="button" onClick={() => { setImageSrc(null); setScanStatus(""); }} className="text-xs text-violet-400 hover:text-violet-300 font-bold flex items-center gap-1">
                        <RotateCw className="w-3.5 h-3.5" /> Ganti Foto
                      </button>
                    </div>

                    {isScanning ? (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-violet-300 flex items-center gap-1.5 font-bold">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> {scanStatus}
                          </span>
                          <span className="font-black text-violet-400">{scanProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-white/10">
                          <motion.div className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full rounded-full" style={{ width: `${scanProgress}%` }} />
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5 justify-center sm:justify-start">
                        <CheckCircle className="w-4 h-4" /> Teks struk berhasil dipindai dan dimasukkan ke form di bawah!
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3.5 bg-slate-950/40 p-4 sm:p-5 rounded-2xl border border-white/10">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <span className="text-xs font-bold text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Hasil Deteksi Otomatis
                    </span>
                    <span className="text-[11px] text-white/50 italic">Dapat diedit jika perlu koreksi</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-white/70 mb-1.5">Tanggal Pengeluaran</label>
                      <input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-violet-500 text-sm font-semibold text-white outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-white/70 mb-1.5">Tipe Transaksi</label>
                      <div className="px-4 py-2.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 font-black text-sm flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" /> Pengeluaran Kas RT
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-white/70 mb-1.5">Keterangan / Keperluan Belanja</label>
                    <input type="text" placeholder="Contoh: Pembelian Semen & Pasir Kerja Bakti (TB. Makmur)" value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 focus:border-violet-500 text-sm font-semibold text-white outline-none" />
                  </div>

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
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-white/50">Rp</span>
                      <input type="number" placeholder="Contoh: 150000" value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-emerald-500/40 focus:border-emerald-400 text-base font-black text-emerald-300 outline-none" />
                    </div>
                  </div>

                  {rawText && (
                    <div className="pt-2">
                      <button type="button" onClick={() => setShowRawText(!showRawText)} className="text-[11px] text-white/50 hover:text-white/80 flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {showRawText ? "Sembunyikan teks scan asli" : "Lihat teks scan asli dari struk"}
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

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10 shrink-0">
            <button type="button" onClick={onClose} disabled={isSaving} className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-sm font-bold text-white transition-all disabled:opacity-50">
              Batal
            </button>
            {imageSrc && (
              <button type="button" onClick={handleSave} disabled={isSaving || isScanning || !form.jumlah} className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 font-black text-sm text-white shadow-xl shadow-emerald-950/40 disabled:opacity-50 transition-all active:scale-95">
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan ke Kas...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" /> Simpan ke Pengeluaran Kas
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
```

---

## 5. Integrasi Halaman Kas RT (`src/components/views/KasView.tsx`)

File `KasView.tsx` diperbarui dengan penambahan:
1. Tombol `[ 📸 Scan / Foto Struk ]` di barisan aksi atas (header).
2. Badge/tombol `[ 🧾 Lihat Nota ]` pada setiap baris pengeluaran yang memiliki lampiran foto struk.
3. Modal penampil foto nota struk resolusi penuh (`previewNota`).
4. Komponen `ScanStrukModal` yang langsung memperbarui state `kasList` dan saldo secara reaktif tanpa perlu refresh halaman.

---

## 6. API Endpoints Kas RT (`src/app/api/kas/route.ts`)

```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const kas = await prisma.kasRT.findMany({ orderBy: { tanggal: "desc" } });
    return NextResponse.json(kas);
  } catch (error) {
    console.error("GET Kas Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const kas = await prisma.kasRT.create({
      data: { ...body, tanggal: new Date(body.tanggal) },
    });
    return NextResponse.json(kas);
  } catch (error) {
    console.error("POST Kas Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
```

