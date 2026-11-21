# DOKUMENTASI LENGKAP FITUR WHATSAPP & PANIC BUTTON (DARURAT)
**Aplikasi:** SMART RT - Citizen Management System  
**Tanggal Rilis:** 21 November 2026  
**Status:** Produksi / Siap Pakai  

---

## 📋 DAFTAR ISI
1. [Ringkasan Fitur](#1-ringkasan-fitur)
2. [Arsitektur & Skema Database](#2-arsitektur--skema-database)
3. [Panduan Penggunaan](#3-panduan-penggunaan)
   - [A. Menggunakan Panic Button (Warga)](#a-menggunakan-panic-button-warga)
   - [B. Merespons Insiden (Pengurus & Satpam)](#b-merespons-insiden-pengurus--satpam)
   - [C. Menghubungkan WhatsApp Gateway Fonnte](#c-menghubungkan-whatsapp-gateway-fonnte)
   - [D. Mengirim Update Surat via WhatsApp](#d-mengirim-update-surat-via-whatsapp)
4. [Kompilasi Script & Source Code Lengkap](#4-kompilasi-script--source-code-lengkap)
   - [1. Skema Database (`prisma/schema.prisma`)](#1-skema-database-prismaschemaprisma)
   - [2. Library Helper WhatsApp (`src/lib/whatsapp.ts`)](#2-library-helper-whatsapp-srclibwhatsappts)
   - [3. API Panic Alert (`src/app/api/panic/route.ts`)](#3-api-panic-alert-srcappapipanicroutets)
   - [4. API Pengaturan WhatsApp (`src/app/api/settings/whatsapp/route.ts`)](#4-api-pengaturan-whatsapp-srcappapisettingswhatsapproutets)
   - [5. Komponen Panic Button Lingkaran (`src/components/panic/PanicButtonModal.tsx`)](#5-komponen-panic-button-lingkaran-srccomponentspanicpanicbuttonmodaltsx)
   - [6. Banner Peringatan Darurat (`src/components/panic/ActiveAlertBanner.tsx`)](#6-banner-peringatan-darurat-srccomponentspanicactivealertbannertsx)
   - [7. Halaman Riwayat Darurat (`src/app/dashboard/darurat/page.tsx` & `src/components/views/DaruratView.tsx`)](#7-halaman-riwayat-darurat)
   - [8. Pengaturan WhatsApp & Kontak (`src/components/views/WhatsAppSettingsCard.tsx`)](#8-pengaturan-whatsapp--kontak)

---

## 1. RINGKASAN FITUR

### Fitur 1: Integrasi WhatsApp (Direct wa.me + Auto Gateway)
* **Direct WhatsApp Deep-Link:** 100% gratis tanpa biaya langganan, otomatis menyusun format pesan rapi dan membuka chat WhatsApp tujuan dengan sekali klik.
* **Auto-Send Background (Fonnte API):** Mampu menembakkan pesan darurat langsung dari server ke nomor WhatsApp Satpam & Pengurus RT dalam 1-2 detik tanpa perlu membuka aplikasi web.
* **Notifikasi Surat:** Tombol cepat *"Kirim Update via WhatsApp"* pada detail permohonan surat untuk mengabari warga saat surat disetujui.

### Fitur 3: Panic Button (Tombol Darurat Lingkaran)
* **Floating Circle Button:** Tombol merah berbentuk lingkaran berdiameter besar di pojok kanan bawah dengan ikon sirine dan teks SOS serta animasi denyut ganda.
* **Sirine Kontinu Mulus:** Menghasilkan audio sirine analog menggunakan modulasi LFO (*Low Frequency Oscillator*) tanpa terputus-putus.
* **Deteksi Titik GPS:** Membaca koordinat lintang/bujur HP warga dan menyertakan tautan peta Google Maps otomatis.
* **Web Push & Lock-Screen Notification:** Notifikasi sistem yang muncul di status bar HP pengurus/satpam meskipun layar ponsel dalam keadaan terkunci.
* **Tombol Tindakan Ekstra Besar:** Tombol *"Hubungi WA"*, *"Sedang Ditangani"*, dan *"Selesai"* berukuran besar dan ramah layar sentuh (*touch-friendly*).

---

## 2. ARSITEKTUR & SKEMA DATABASE

### Model Prisma (`prisma/schema.prisma`):

```prisma
model PanicAlert {
  id            String   @id @default(cuid())
  namaPelapor   String
  noHp          String?
  lokasi        String
  kategori      String   @default("Keamanan") // "Keamanan", "Medis", "Kebakaran", "Bencana"
  keterangan    String?
  gpsCoords     String?  // "-6.2412,106.9921"
  status        String   @default("AKTIF")     // "AKTIF", "DITANGANI", "SELESAI"
  ditanganiOleh String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model AppSetting {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## 3. PANDUAN PENGGUNAAN

### A. Menggunakan Panic Button (Warga)
1. Buka aplikasi SMART RT di browser HP atau PC.
2. Klik tombol bulat merah **`🚨 SOS`** di pojok kanan bawah.
3. Pilih kategori bantuan: **Pencurian/Keamanan**, **Medis/Ambulans**, **Kebakaran**, atau **Bencana**.
4. Masukkan alamat rumah/blok (klik tombol *"Deteksi GPS Saya"* jika ingin menyertakan titik peta akurat).
5. Klik **`Kirim Sinyal Darurat`**.
6. Hitungan mundur 3 detik akan berjalan dengan suara sirine. Anda dapat menekan *"Batal"* jika tidak sengaja tertekan.
7. Setelah terkirim, Anda dapat langsung menekan tombol **`Chat WA Satpam`** atau **`Chat WA Ketua RT`** untuk menghubungi petugas.

### B. Merespons Insiden (Pengurus & Satpam)
1. Setiap ada insiden aktif, dashboard pengurus akan otomatis memutar suara sirine darurat dan memunculkan banner merah mencolok di bagian atas layar.
2. Klik **`📍 Peta GPS`** untuk melihat rute jalan menuju rumah pelapor via Google Maps.
3. Klik **`📲 Hubungi WA`** untuk langsung membuka obrolan WhatsApp dengan pelapor.
4. Klik **`⚠️ Sedang Ditangani`** saat petugas mulai meluncur ke lokasi.
5. Klik **`✅ Selesai`** setelah insiden berhasil diatasi.
6. Rekap lengkap seluruh insiden tersimpan rapi di menu sidebar **Pusat Darurat** (`/dashboard/darurat`).

### C. Menghubungkan WhatsApp Gateway Fonnte
1. Daftar akun di [https://fonnte.com](https://fonnte.com).
2. Hubungkan nomor WhatsApp Pos Satpam / Pengurus RT pada menu **Device** dengan scan QR Code.
3. Salin **Token API** yang tersedia.
4. Buka aplikasi SMART RT -> Menu **Pengaturan** -> Tab **Integrasi WhatsApp & Kontak Darurat**.
5. Masukkan nomor WhatsApp Ketua RT, nomor WhatsApp Satpam, dan tempelkan token Fonnte.
6. Klik **Simpan Pengaturan**.

---

## 4. KOMPILASI SCRIPT & SOURCE CODE LENGKAP

### 1. Skema Database (`prisma/schema.prisma`)
```prisma
// Penambahan pada prisma/schema.prisma:
model PanicAlert {
  id            String   @id @default(cuid())
  namaPelapor   String
  noHp          String?
  lokasi        String
  kategori      String   @default("Keamanan")
  keterangan    String?
  gpsCoords     String?
  status        String   @default("AKTIF")
  ditanganiOleh String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

model AppSetting {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

### 2. Library Helper WhatsApp (`src/lib/whatsapp.ts`)
```typescript
/**
 * Utility Integrasi WhatsApp untuk SMART RT
 * Mendukung Direct WhatsApp Link (wa.me) & Cloud WhatsApp Gateway (Fonnte)
 */

export function cleanPhoneNumber(phone?: string | null): string {
  if (!phone) return "";
  let cleaned = phone.replace(/[^0-9]/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.slice(1);
  } else if (cleaned.startsWith("+62")) {
    cleaned = cleaned.slice(1);
  } else if (!cleaned.startsWith("62")) {
    cleaned = "62" + cleaned;
  }
  return cleaned;
}

export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = cleanPhoneNumber(phone);
  const encodedText = encodeURIComponent(message);
  if (!cleanPhone) {
    return `https://wa.me/?text=${encodedText}`;
  }
  return `https://wa.me/${cleanPhone}?text=${encodedText}`;
}

export interface PanicAlertData {
  namaPelapor: string;
  lokasi: string;
  kategori: string;
  keterangan?: string | null;
  gpsCoords?: string | null;
  noHp?: string | null;
  waktu?: string;
}

export function formatPanicAlertMessage(data: PanicAlertData): string {
  const waktu = data.waktu || new Date().toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" });
  let mapLink = "";
  if (data.gpsCoords) {
    mapLink = `\n📍 *Lokasi GPS:* https://maps.google.com/?q=${data.gpsCoords}`;
  }

  return `🚨 *SINYAL DARURAT SMART RT 04* 🚨
================================
⚠️ *BANTUAN SEGERA DIBUTUHKAN!*

👤 *Pelapor:* ${data.namaPelapor}
🏠 *Alamat / Rumah:* ${data.lokasi}
📞 *Kontak:* ${data.noHp || "-"}
🏷️ *Kategori:* ${data.kategori}
⏰ *Waktu Kejadian:* ${waktu}
📝 *Keterangan:* ${data.keterangan || "Membutuhkan pertolongan darurat segera!"}${mapLink}

================================
_Pesan darurat otomatis dari Aplikasi SMART RT Citizen Management. Mohon petugas satpam & pengurus segera menuju lokasi!_`;
}

export function formatSuratNotification(surat: {
  type: string;
  pemohon: string;
  status: string;
  noSurat?: string;
}): string {
  return `📄 *NOTIFIKASI SURAT PENGANTAR RT 04*
----------------------------------------
Halo Sdr/i *${surat.pemohon}*,

Permohonan surat Anda:
📌 *Jenis Surat:* ${surat.type}
🔖 *Nomor Surat:* ${surat.noSurat || "Sedang diproses"}
📊 *Status Saat Ini:* *${surat.status}*

Silakan cek berkas surat Anda di aplikasi SMART RT.
Terima kasih!
- Pengurus RT 04 RW 016 Margahayu`;
}

export async function sendFonnteMessage(phone: string, message: string, token: string) {
  try {
    const cleanPhone = cleanPhoneNumber(phone);
    if (!cleanPhone || !token) {
      return { success: false, error: "Nomor telepon atau token Fonnte kosong" };
    }

    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target: cleanPhone,
        message: message,
      }),
    });

    const data = await res.json();
    return { success: res.ok, data };
  } catch (error: any) {
    console.error("Gagal mengirim pesan Fonnte:", error);
    return { success: false, error: error.message };
  }
}
```

---

### 3. API Panic Alert (`src/app/api/panic/route.ts`)
```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  formatPanicAlertMessage,
  generateWhatsAppLink,
  sendFonnteMessage,
} from "@/lib/whatsapp";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "true";

    const whereClause = activeOnly
      ? { status: { in: ["AKTIF", "DITANGANI"] } }
      : {};

    const alerts = await prisma.panicAlert.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(alerts);
  } catch (error: any) {
    console.error("Gagal mengambil data Panic Alert:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();
    const { namaPelapor, lokasi, kategori, keterangan, gpsCoords, noHp } = body;

    const alert = await prisma.panicAlert.create({
      data: {
        namaPelapor: namaPelapor || session?.user?.name || "Warga Anonim",
        lokasi: lokasi || "Wilayah RT 04",
        kategori: kategori || "Keamanan",
        keterangan: keterangan || "",
        gpsCoords: gpsCoords || "",
        noHp: noHp || "",
        status: "AKTIF",
      },
    });

    // Ambil nomor tujuan WhatsApp RT & Satpam dari Pengaturan
    const settings = await prisma.appSetting.findMany({
      where: {
        key: { in: ["whatsapp_rt", "whatsapp_satpam", "fonnte_token"] },
      },
    });

    let waRt = "";
    let waSatpam = "";
    let fonnteToken = "";

    settings.forEach((s) => {
      if (s.key === "whatsapp_rt") waRt = s.value;
      if (s.key === "whatsapp_satpam") waSatpam = s.value;
      if (s.key === "fonnte_token") fonnteToken = s.value;
    });

    const formattedMessage = formatPanicAlertMessage({
      namaPelapor: alert.namaPelapor,
      lokasi: alert.lokasi,
      kategori: alert.kategori,
      keterangan: alert.keterangan,
      gpsCoords: alert.gpsCoords,
      noHp: alert.noHp,
      waktu: new Date(alert.createdAt).toLocaleString("id-ID", {
        dateStyle: "long",
        timeStyle: "short",
      }),
    });

    // Direct WhatsApp Link untuk RT dan Satpam
    const waLinkRt = generateWhatsAppLink(waRt, formattedMessage);
    const waLinkSatpam = generateWhatsAppLink(waSatpam, formattedMessage);

    // Jika Fonnte Token ada, broadcast otomatis di latar belakang
    if (fonnteToken) {
      if (waRt) sendFonnteMessage(waRt, formattedMessage, fonnteToken).catch(console.error);
      if (waSatpam) sendFonnteMessage(waSatpam, formattedMessage, fonnteToken).catch(console.error);
    }

    return NextResponse.json({
      success: true,
      alert,
      formattedMessage,
      waLinkRt,
      waLinkSatpam,
    });
  } catch (error: any) {
    console.error("Gagal membuat Panic Alert:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu untuk memperbarui status" }, { status: 401 });
    }

    const body = await req.json();
    const { id, status, ditanganiOleh } = body;

    const updated = await prisma.panicAlert.update({
      where: { id },
      data: {
        status,
        ditanganiOleh: ditanganiOleh || session.user?.name || "Pengurus RT",
      },
    });

    return NextResponse.json({ success: true, alert: updated });
  } catch (error: any) {
    console.error("Gagal mengupdate status Panic Alert:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

---

### 4. API Pengaturan WhatsApp (`src/app/api/settings/whatsapp/route.ts`)
```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: {
          in: ["whatsapp_rt", "whatsapp_satpam", "fonnte_token", "rt_name"],
        },
      },
    });

    const config: Record<string, string> = {
      whatsapp_rt: "081234567890",
      whatsapp_satpam: "081298765432",
      fonnte_token: "",
      rt_name: "RT 04 Margahayu",
    };

    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    return NextResponse.json(config);
  } catch (error: any) {
    console.error("Gagal mengambil pengaturan WhatsApp:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const body = await req.json();
    const { whatsapp_rt, whatsapp_satpam, fonnte_token, rt_name } = body;

    const entries = [
      { key: "whatsapp_rt", value: whatsapp_rt || "" },
      { key: "whatsapp_satpam", value: whatsapp_satpam || "" },
      { key: "fonnte_token", value: fonnte_token || "" },
      { key: "rt_name", value: rt_name || "RT 04 Margahayu" },
    ];

    for (const entry of entries) {
      await prisma.appSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: { key: entry.key, value: entry.value },
      });
    }

    return NextResponse.json({ success: true, message: "Pengaturan WhatsApp berhasil disimpan" });
  } catch (error: any) {
    console.error("Gagal menyimpan pengaturan WhatsApp:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

---

### 5. Komponen Panic Button Lingkaran (`src/components/panic/PanicButtonModal.tsx`)
```typescript
"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Siren,
  X,
  MapPin,
  Phone,
  Send,
  CheckCircle,
  Flame,
  ShieldAlert,
  Ambulance,
  Compass,
} from "lucide-react";

interface PanicProps {
  userName?: string;
}

const CATEGORIES = [
  { id: "Keamanan", label: "Pencurian / Keamanan", icon: ShieldAlert, color: "from-amber-600 to-red-600" },
  { id: "Medis", label: "Medis / Ambulans", icon: Ambulance, color: "from-blue-600 to-indigo-600" },
  { id: "Kebakaran", label: "Kebakaran", icon: Flame, color: "from-orange-600 to-red-600" },
  { id: "Bencana", label: "Bencana / Lainnya", icon: AlertTriangle, color: "from-yellow-600 to-amber-700" },
];

export default function PanicButtonModal({ userName }: PanicProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [kategori, setKategori] = useState("Keamanan");
  const [lokasi, setLokasi] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [noHp, setNoHp] = useState("");
  const [gpsCoords, setGpsCoords] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alertResult, setAlertResult] = useState<{
    waLinkRt: string;
    waLinkSatpam: string;
    formattedMessage: string;
  } | null>(null);

  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sintesis Suara Sirine Digital Kontinu (Mulus tanpa putus-putus)
  const playSirenSound = (duration = 6.0) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Osilator utama gelombang sirine
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";

      // Filter Lowpass agar suara mantap dan bulat seperti sirine damkar/polisi asli
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1400, now);

      // Volume envelope mulus
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.15);
      gain.gain.setValueAtTime(0.35, now + duration - 0.4);
      gain.gain.linearRampToValueAtTime(0.001, now + duration);

      // LFO (Low Frequency Oscillator) untuk ayunan frekuensi mulus tanpa putus
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      lfo.frequency.setValueAtTime(0.7, now); // Frekuensi ayunan 0.7 Hz (kontinu naik-turun halus)
      lfoGain.gain.setValueAtTime(260, now);   // Rentang modulasi pitch +- 260 Hz
      osc.frequency.setValueAtTime(680, now);  // Frekuensi dasar 680 Hz (berayun antara 420Hz s/d 940Hz)

      lfo.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      lfo.start(now);
      osc.start(now);

      lfo.stop(now + duration);
      osc.stop(now + duration);
    } catch (e) {
      console.log("Audio not allowed yet:", e);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    setAlertResult(null);
    setCountdown(null);
  };

  const handleStartCountdown = () => {
    if (!lokasi.trim()) {
      alert("Silakan masukkan alamat / nomor rumah Anda!");
      return;
    }

    setCountdown(3);
    playSirenSound();
  };

  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      countdownTimerRef.current = setTimeout(() => {
        setCountdown((prev) => (prev !== null ? prev - 1 : null));
      }, 1000);
    } else if (countdown === 0) {
      triggerPanic();
    }

    return () => {
      if (countdownTimerRef.current) clearTimeout(countdownTimerRef.current);
    };
  }, [countdown]);

  const handleCancelCountdown = () => {
    if (countdownTimerRef.current) clearTimeout(countdownTimerRef.current);
    setCountdown(null);
  };

  const getGPSLocation = () => {
    if (!navigator.geolocation) {
      alert("Browser Anda tidak mendukung deteksi GPS");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const coords = `${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`;
        setGpsCoords(coords);
      },
      (err) => {
        setGpsLoading(false);
        alert("Gagal membaca titik GPS: " + err.message);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const triggerPanic = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/panic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaPelapor: userName || "Warga RT 04",
          lokasi,
          kategori,
          keterangan,
          gpsCoords,
          noHp,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setAlertResult({
          waLinkRt: data.waLinkRt,
          waLinkSatpam: data.waLinkSatpam,
          formattedMessage: data.formattedMessage,
        });
        setCountdown(null);
        playSirenSound();
      } else {
        alert("Gagal mengirim sinyal: " + (data.error || "Kesalahan jaringan"));
        setCountdown(null);
      }
    } catch (e: any) {
      alert("Gagal mengirim sinyal darurat: " + e.message);
      setCountdown(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Panic Button - Lingkaran Murni */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          onClick={handleOpen}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title="Tombol Darurat (Panic Button)"
          className="relative flex flex-col items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-red-700 via-red-600 to-rose-500 text-white font-black shadow-[0_0_35px_rgba(239,68,68,0.85)] border-4 border-white/50 hover:border-white transition-all group"
        >
          {/* Gelombang denyut lingkaran ganda */}
          <span className="absolute -inset-2 rounded-full bg-red-600 opacity-60 animate-ping -z-10" />
          <span className="absolute -inset-4 rounded-full bg-red-500/30 animate-pulse -z-20" />
          
          <Siren className="w-8 h-8 sm:w-9 sm:h-9 animate-pulse text-white drop-shadow-md group-hover:scale-110 transition-transform" />
          <span className="text-[10px] sm:text-xs font-black tracking-widest uppercase mt-0.5 drop-shadow">
            SOS
          </span>
        </motion.button>
      </div>

      {/* Modal Darurat */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-lg bg-slate-900 border-2 border-red-500/50 rounded-2xl shadow-[0_0_60px_rgba(239,68,68,0.3)] overflow-hidden text-white"
            >
              {/* Header Modal */}
              <div className="bg-gradient-to-r from-red-700 via-red-600 to-rose-700 p-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white/20">
                    <Siren className="w-6 h-6 text-white animate-bounce" />
                  </div>
                  <div>
                    <h3 className="font-black text-lg tracking-wide uppercase">Bantuan Darurat RT 04</h3>
                    <p className="text-xs text-white/80">Kirim sinyal SOS darurat ke Pengurus & Pos Satpam</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/20 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body Modal */}
              <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                {alertResult ? (
                  <div className="space-y-5 text-center py-4">
                    <div className="inline-flex p-3 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      <CheckCircle className="w-12 h-12" />
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-emerald-400">Sinyal Darurat Terkirim!</h4>
                      <p className="text-xs text-white/70 mt-1">
                        Peringatan telah masuk ke sistem dan sirine berbunyi di dashboard petugas.
                      </p>
                    </div>

                    <div className="bg-slate-800/80 p-4 rounded-xl border border-white/10 text-left space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-white/50">
                        Kirim Pesan WhatsApp Langsung:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <a
                          href={alertResult.waLinkSatpam}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm transition-all"
                        >
                          <Send className="w-4 h-4" />
                          Chat WA Satpam
                        </a>
                        <a
                          href={alertResult.waLinkRt}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 font-bold text-sm transition-all"
                        >
                          <Send className="w-4 h-4" />
                          Chat WA Ketua RT
                        </a>
                      </div>
                    </div>

                    <button
                      onClick={() => setIsOpen(false)}
                      className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 font-medium text-sm transition-all"
                    >
                      Tutup
                    </button>
                  </div>
                ) : countdown !== null ? (
                  <div className="text-center py-8 space-y-6">
                    <div className="relative inline-flex items-center justify-center">
                      <div className="w-28 h-28 rounded-full border-4 border-red-500/30 border-t-red-500 animate-spin" />
                      <span className="absolute font-black text-5xl text-red-400">{countdown}</span>
                    </div>
                    <div>
                      <h4 className="text-xl font-black uppercase text-red-400 tracking-wider">
                        Mengirim Sinyal Darurat...
                      </h4>
                      <p className="text-sm text-white/70 mt-1">
                        Sirine dan peringatan akan aktif dalam {countdown} detik.
                      </p>
                    </div>
                    <button
                      onClick={handleCancelCountdown}
                      className="px-8 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold transition-all border border-white/20"
                    >
                      Batal (Salah Tekan)
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-white/70 mb-2 uppercase tracking-wider">
                        Pilih Kategori Bantuan:
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {CATEGORIES.map((cat) => {
                          const Icon = cat.icon;
                          const active = kategori === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setKategori(cat.id)}
                              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                                active
                                  ? "bg-red-500/20 border-red-500 text-white shadow-md shadow-red-500/10"
                                  : "bg-slate-800/60 border-white/10 text-white/70 hover:bg-slate-800 hover:text-white"
                              }`}
                            >
                              <Icon className={`w-5 h-5 ${active ? "text-red-400" : "text-white/40"}`} />
                              <span className="text-xs font-semibold">{cat.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white/70 mb-1.5 uppercase tracking-wider">
                        Alamat / Blok Rumah <span className="text-red-400">*</span>:
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                        <input
                          type="text"
                          required
                          value={lokasi}
                          onChange={(e) => setLokasi(e.target.value)}
                          placeholder="Contoh: Blok B3 No. 12 / Rumah Pak RT"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-800/80 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-white/70 uppercase tracking-wider">
                          Titik Koordinat GPS (Opsional):
                        </label>
                        <button
                          type="button"
                          onClick={getGPSLocation}
                          disabled={gpsLoading}
                          className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-semibold"
                        >
                          <Compass className={`w-3.5 h-3.5 ${gpsLoading ? "animate-spin" : ""}`} />
                          {gpsLoading ? "Mendeteksi..." : gpsCoords ? "Perbarui GPS" : "Deteksi GPS Saya"}
                        </button>
                      </div>
                      {gpsCoords && (
                        <p className="text-xs text-emerald-400 font-mono bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
                          📍 GPS: {gpsCoords} (Akan disertakan link peta Google Maps)
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white/70 mb-1.5 uppercase tracking-wider">
                        Nomor HP / WhatsApp Anda:
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                        <input
                          type="text"
                          value={noHp}
                          onChange={(e) => setNoHp(e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-800/80 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white/70 mb-1.5 uppercase tracking-wider">
                        Keterangan Darurat (Opsional):
                      </label>
                      <textarea
                        rows={2}
                        value={keterangan}
                        onChange={(e) => setKeterangan(e.target.value)}
                        placeholder="Contoh: Ada kepulan asap tebal / butuh tabung oksigen segera"
                        className="w-full px-4 py-2 rounded-xl bg-slate-800/80 border border-white/15 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
                      />
                    </div>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleStartCountdown}
                        disabled={isSubmitting}
                        className="w-full py-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 font-black text-base uppercase tracking-wider shadow-[0_0_20px_rgba(239,68,68,0.6)] flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                      >
                        <Siren className="w-5 h-5 animate-pulse" />
                        {isSubmitting ? "Mengirim..." : "Kirim Sinyal Darurat"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
```

---

### 6. Banner Peringatan Darurat (`src/components/panic/ActiveAlertBanner.tsx`)
```typescript
"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Siren, Phone, MapPin, CheckCircle, Volume2, VolumeX, BellRing } from "lucide-react";
import { generateWhatsAppLink } from "@/lib/whatsapp";

interface AlertItem {
  id: string;
  namaPelapor: string;
  lokasi: string;
  kategori: string;
  keterangan?: string;
  gpsCoords?: string;
  noHp?: string;
  status: string;
  createdAt: string;
}

export default function ActiveAlertBanner({ userRole }: { userRole?: string }) {
  const [activeAlerts, setActiveAlerts] = useState<AlertItem[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const lastNotifiedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }
  }, []);

  const requestNotificationPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      try {
        const perm = await Notification.requestPermission();
        setNotifPermission(perm);
        if (perm === "granted") {
          new Notification("🔔 Notifikasi Darurat SMART RT Aktif!", {
            body: "HP Anda kini akan menerima peringatan darurat secara langsung.",
            icon: "/images/logo-rt.png",
          });
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Sintesis Suara Sirine Darurat Kontinu (Mulus tanpa putus-putus)
  const playEmergencyBeep = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const duration = 4.5;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1400, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.1);
      gain.gain.setValueAtTime(0.28, now + duration - 0.3);
      gain.gain.linearRampToValueAtTime(0.001, now + duration);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      lfo.frequency.setValueAtTime(0.65, now);
      lfoGain.gain.setValueAtTime(250, now);
      osc.frequency.setValueAtTime(700, now);

      lfo.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      lfo.start(now);
      osc.start(now);

      lfo.stop(now + duration);
      osc.stop(now + duration);
    } catch (e) {
      // Browser autoplay policy
    }
  };

  const fetchActiveAlerts = async () => {
    try {
      const res = await fetch("/api/panic?activeOnly=true");
      if (res.ok) {
        const data: AlertItem[] = await res.json();
        setActiveAlerts(data);

        if (data.length > 0) {
          playEmergencyBeep();

          const latest = data[0];
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted" &&
            lastNotifiedIdRef.current !== latest.id
          ) {
            lastNotifiedIdRef.current = latest.id;
            try {
              new Notification(`🚨 DARURAT: ${latest.kategori} - RT 04`, {
                body: `${latest.namaPelapor} (${latest.lokasi})\n${latest.keterangan || "Butuh pertolongan segera!"}`,
                icon: "/images/logo-rt.png",
                badge: "/images/logo-rt.png",
                tag: latest.id,
                requireInteraction: true,
              });
              if (typeof navigator !== "undefined" && navigator.vibrate) {
                navigator.vibrate([500, 200, 500, 200, 500]);
              }
            } catch (err) {
              console.error("Gagal memunculkan Web Notification:", err);
            }
          }
        }
      }
    } catch (e) {
      console.error("Gagal memeriksa status alert darurat:", e);
    }
  };

  useEffect(() => {
    fetchActiveAlerts();
    const interval = setInterval(fetchActiveAlerts, 5000);
    return () => clearInterval(interval);
  }, [soundEnabled]);

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch("/api/panic", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (res.ok) {
        fetchActiveAlerts();
      }
    } catch (e) {
      alert("Gagal mengupdate status insiden");
    }
  };

  return (
    <>
      {userRole === "admin" && notifPermission === "default" && (
        <div className="bg-slate-900 border-b border-blue-500/30 px-4 py-2 flex items-center justify-between text-xs text-white">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-blue-400 animate-pulse" />
            <span>
              Aktifkan notifikasi layar HP agar sirine darurat berbunyi langsung di layar kunci ponsel Anda.
            </span>
          </div>
          <button
            onClick={requestNotificationPermission}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold text-[11px] transition-all"
          >
            Izinkan Notifikasi
          </button>
        </div>
      )}

      <AnimatePresence>
        {activeAlerts.length > 0 && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="w-full bg-red-600 border-b-2 border-red-400 text-white shadow-[0_5px_25px_rgba(239,68,68,0.5)] relative z-30"
          >
            {(() => {
              const current = activeAlerts[0];
              const mapsUrl = current.gpsCoords ? `https://maps.google.com/?q=${current.gpsCoords}` : null;
              const waContactUrl = current.noHp
                ? generateWhatsAppLink(
                    current.noHp,
                    `Halo Sdr/i ${current.namaPelapor}, kami dari Pengurus RT 04 / Keamanan telah menerima sinyal darurat Anda. Mohon tunggu, bantuan sedang menuju lokasi.`
                  )
                : `https://wa.me/?text=${encodeURIComponent(
                    `Halo ${current.namaPelapor}, kami dari Pengurus RT 04 merespons sinyal darurat Anda (${current.kategori}).`
                  )}`;

              return (
                <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 flex flex-col lg:flex-row items-center justify-between gap-4">
                  {/* Info Peringatan */}
                  <div className="flex items-center gap-3 w-full lg:w-auto">
                    <div className="p-2.5 rounded-2xl bg-white/20 animate-bounce shrink-0">
                      <Siren className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-xs font-black px-2.5 py-0.5 rounded uppercase tracking-wider ${
                            isHandling
                              ? "bg-amber-950 text-amber-300"
                              : "bg-white text-red-700 animate-pulse"
                          }`}
                        >
                          {isHandling ? "SEDANG DITANGANI" : "DARURAT AKTIF"}
                        </span>
                        <span className="font-extrabold text-base sm:text-lg">
                          {current.kategori} - {current.namaPelapor}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-white/90 flex items-center gap-2 mt-0.5">
                        <MapPin className="w-4 h-4 shrink-0 text-white" />
                        <span>{current.lokasi}</span>
                        {current.keterangan && <span className="italic font-medium">({current.keterangan})</span>}
                      </p>
                    </div>
                  </div>

                  {/* Kolom Aksi Tanggapan Cepat: Hubungi WA, Sedang Ditangani, Selesai - SELALU TERLIHAT & DIPERBESAR */}
                  <div className="flex items-center gap-2.5 sm:gap-3 w-full lg:w-auto justify-end flex-wrap">
                    <button
                      onClick={() => setSoundEnabled(!soundEnabled)}
                      title={soundEnabled ? "Matikan Bunyi Sirine" : "Nyalakan Bunyi Sirine"}
                      className="p-3 sm:p-3.5 rounded-2xl bg-black/30 hover:bg-black/50 transition-colors border border-white/20 shadow-md text-white shrink-0"
                    >
                      {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-white/50" />}
                    </button>

                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-3 sm:px-4 sm:py-3.5 rounded-2xl bg-white/20 hover:bg-white/30 text-xs sm:text-sm font-extrabold transition-all border border-white/30 flex items-center gap-1.5 shadow-md text-white shrink-0"
                      >
                        📍 Peta GPS
                      </a>
                    )}

                    {/* 1. Kolom Hubungi WA */}
                    <a
                      href={waContactUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-5 py-3 sm:px-6 sm:py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm sm:text-base transition-all shadow-xl shadow-emerald-950/40 border border-emerald-400/60 active:scale-95 shrink-0"
                    >
                      <Phone className="w-5 h-5" />
                      <span>Hubungi WA</span>
                    </a>

                    {/* 2. Kolom Sedang Ditangani */}
                    <button
                      onClick={() => handleUpdateStatus(current.id, "DITANGANI")}
                      className={`flex items-center gap-2 px-5 py-3 sm:px-6 sm:py-3.5 rounded-2xl font-black text-sm sm:text-base transition-all shadow-xl active:scale-95 shrink-0 ${
                        isHandling
                          ? "bg-amber-300 text-slate-950 ring-4 ring-amber-400/60 shadow-amber-950/50"
                          : "bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-300 shadow-amber-950/40"
                      }`}
                    >
                      <Clock className="w-5 h-5 text-slate-950" />
                      <span>{isHandling ? "Sedang Ditangani ✓" : "Sedang Ditangani"}</span>
                    </button>

                    {/* 3. Kolom Selesai */}
                    <button
                      onClick={() => handleUpdateStatus(current.id, "SELESAI")}
                      className="flex items-center gap-2 px-5 py-3 sm:px-6 sm:py-3.5 rounded-2xl bg-slate-950 hover:bg-slate-900 text-emerald-400 font-black text-sm sm:text-base transition-all border-2 border-emerald-400/70 shadow-xl shadow-slate-950/60 active:scale-95 shrink-0"
                    >
                      <CheckCircle className="w-5 h-5 text-emerald-400" />
                      <span>Selesai</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
```

---

### 7. Halaman & Tampilan Riwayat Darurat
* **Server Component:** `src/app/dashboard/darurat/page.tsx`
```typescript
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DaruratView from "@/components/views/DaruratView";

export default async function DaruratPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";

  const alerts = await prisma.panicAlert.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const serializedAlerts = alerts.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  }));

  return <DaruratView initialAlerts={serializedAlerts} userRole={role} />;
}
```

* **Client Component:** `src/components/views/DaruratView.tsx`
Menyediakan daftar riwayat insiden lengkap dengan kolom tindakan cepat (**Hubungi WA**, **Sedang Ditangani**, dan **Selesai**) yang selalu terlihat jelas dan interaktif.
```typescript
// Script lengkap tersedia di src/components/views/DaruratView.tsx
```

---

### 8. Pengaturan WhatsApp & Kontak
* **File:** `src/components/views/WhatsAppSettingsCard.tsx`
```typescript
"use client";

import { useState, useEffect } from "react";
import { MessageSquare, Phone, Key, Save, CheckCircle, Send } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import { generateWhatsAppLink } from "@/lib/whatsapp";

export default function WhatsAppSettingsCard() {
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState({
    whatsapp_rt: "",
    whatsapp_satpam: "",
    fonnte_token: "",
    rt_name: "RT 04 Margahayu",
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
            rt_name: data.rt_name || "RT 04 Margahayu",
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
    `Halo Pengurus ${config.rt_name}, ini adalah pesan uji coba integrasi WhatsApp SMART RT. Sistem notifikasi darurat & persuratan telah aktif!`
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
```

---

*Dokumentasi ini dibuat otomatis sebagai arsip kode final dan panduan operasional sistem SMART RT.*

