# Dokumentasi Fitur: CCTV Lingkungan & Pemantauan Keamanan RT (Live Stream)
**SMART RT Next.js Application**

Dokumen ini memuat arsitektur lengkap, skema basis data, dan seluruh kode sumber (source code) implementasi fitur pemantauan CCTV Lingkungan terpadu 24 jam untuk warga dan pengurus RT 04.

---

## Daftar Isi
1. [Gambaran Fitur & Spesifikasi Teknis](#1-gambaran-fitur--spesifikasi-teknis)
2. [Format Streaming & Kompatibilitas Hardware](#2-format-streaming--kompatibilitas-hardware)
3. [Perubahan Skema Basis Data (Prisma & Turso)](#3-perubahan-skema-basis-data-prisma--turso)
4. [Komponen Pemutar CCTV Live (`src/components/cctv/CCTVPlayer.tsx`)](#4-komponen-pemutar-cctv-live-srccomponentscctvcctvplayertsx)
5. [Komponen Modal Tambah & Edit Kamera (`src/components/cctv/CCTVModal.tsx`)](#5-komponen-modal-tambah--edit-kamera-srccomponentscctvcctvmodaltsx)
6. [Halaman Utama Pemantauan CCTV (`src/components/views/CCTVView.tsx`)](#6-halaman-utama-pemantauan-cctv-srccomponentsviewscctvviewtsx)
7. [Server Route & Autoseed Bawaan (`src/app/dashboard/cctv/page.tsx`)](#7-server-route--autoseed-bawaan-srcappdashboardcctvpagetsx)
8. [API Endpoints CCTV (`src/app/api/cctv/route.ts` & `[id]/route.ts`)](#8-api-endpoints-cctv-srcappapicctvroutets--idroutets)
9. [Navigasi Menu Sidebar (`src/components/layout/Sidebar.tsx`)](#9-navigasi-menu-sidebar-srccomponentslayoutsidebartsx)

---

## 1. Gambaran Fitur & Spesifikasi Teknis
Fitur CCTV Lingkungan terintegrasi langsung pada sistem SMART RT untuk pemantauan keamanan real-time:
1. **Multi-Camera Grid & Theater Focus View:**
   - **Mode Grid (Multi 2x2):** Memantau seluruh titik sudut RT sekaligus dalam satu layar terbagi.
   - **Mode Fokus 1 Kamera:** Memperbesar salah satu kamera secara detail dengan deretan tombol thumbnail kamera lain di bagian bawah.
2. **On-Screen Display (OSD) Realtime:**
   - Menampilkan label `🔴 LIVE` berkedip dan status koneksi kamera (ONLINE / OFFLINE).
   - Menampilkan jam digital milidetik CCTV berformat `YYYY-MM-DD HH:mm:ss WIB` yang terus berdetak sinkron.
   - Efek garis scanline monitor keamanan semi-transparan untuk nuansa visual ruang kontrol CCTV profesional.
3. **Fitur Tangkap Layar Instan (Snapshot Watermark):**
   - Pengurus atau satpam dapat mengklik tombol kamera 📸 untuk mengambil foto detik itu juga jika melihat gerak-gerik mencurigakan.
   - Gambar yang diunduh otomatis diberi stempel watermark resmi: Nama Kamera, Lokasi, dan Tanggal/Jam Kejadian.
4. **Full-Screen Mode:**
   - Mendukung perbesaran layar penuh (*fullscreen*) satu klik, sangat cocok ditampilkan pada monitor Smart TV di Pos Satpam atau ponsel pintar.
5. **Koneksi Cepat Pos Satpam:**
   - Tombol langsung terhubung ke WhatsApp petugas jaga pos satpam untuk respon tanggap cepat.

---

## 2. Format Streaming & Kompatibilitas Hardware
Sistem mendukung berbagai variasi IP Camera / DVR / NVR yang umum digunakan di Indonesia:
- **HLS (.m3u8):** Format modern standar web (*HTTP Live Streaming*). Diproses melalui engine `hls.js` pada browser Chromium/Firefox dan native player pada browser Safari iOS.
- **Direct Video / WebRTC / MP4:** Mendukung streaming langsung dari RTSPtoWeb gateway, MediaMTX, go2rtc, atau file video lokal/cloud.
- **Embed / Iframe:** Mendukung streaming dari platform cloud kamera (Ezviz Studio Cloud, Dahua DMSS Web, YouTube Live unlisted).
- **Snapshot Auto-Refresh:** Mengambil foto berkala (1-2 detik) dari endpoint snapshot kamera lokal.

---

## 3. Perubahan Skema Basis Data (Prisma & Turso)

Pada `prisma/schema.prisma` ditambahkan model `CCTVCamera`:
```prisma
model CCTVCamera {
  id          String   @id @default(cuid())
  name        String
  location    String
  streamUrl   String
  type        String   @default("hls") // "hls", "embed", "snapshot"
  status      String   @default("ONLINE") // "ONLINE", "OFFLINE"
  isDemo      Boolean  @default(false)
  orderIndex  Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### Eksekusi Migrasi SQL (Turso LibSQL / SQLite):
```sql
CREATE TABLE IF NOT EXISTS CCTVCamera (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  streamUrl TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'hls',
  status TEXT NOT NULL DEFAULT 'ONLINE',
  isDemo INTEGER NOT NULL DEFAULT 0,
  orderIndex INTEGER NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

---

## 4. Komponen Pemutar CCTV Live (`src/components/cctv/CCTVPlayer.tsx`)

```typescript
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Camera,
  RefreshCw,
  Volume2,
  VolumeX,
  AlertTriangle,
} from "lucide-react";

interface CCTVPlayerProps {
  id: string;
  name: string;
  location: string;
  streamUrl: string;
  type?: string;
  status: string;
  isFocused?: boolean;
  onFocus?: () => void;
}

export default function CCTVPlayer({
  name,
  location,
  streamUrl,
  type = "hls",
  status,
  isFocused,
}: CCTVPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState("");
  const [snapshotSuccess, setSnapshotSuccess] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const d = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const t = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      setCurrentTimeStr(`${d} ${t} WIB`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!videoRef.current || status === "OFFLINE" || type === "embed") return;

    let hlsInstance: any = null;
    const video = videoRef.current;
    const isHlsUrl = streamUrl.includes(".m3u8") || type === "hls";

    const initHls = async () => {
      try {
        const HlsModule = await import("hls.js");
        const Hls = HlsModule.default;

        if (Hls.isSupported() && isHlsUrl) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 90,
          });
          hlsInstance = hls;
          hls.loadSource(streamUrl);
          hls.attachMedia(video);

          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            video.play().catch(() => {});
            setIsPlaying(true);
          });
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = streamUrl;
          video.play().catch(() => {});
          setIsPlaying(true);
        } else {
          video.src = streamUrl;
          video.play().catch(() => {});
          setIsPlaying(true);
        }
      } catch (err) {
        video.src = streamUrl;
        video.play().catch(() => {});
      }
    };

    initHls();

    return () => {
      if (hlsInstance) hlsInstance.destroy();
    };
  }, [streamUrl, status, type]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const captureSnapshot = () => {
    if (!videoRef.current) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 1280;
      canvas.height = videoRef.current.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(20, 20, 420, 75);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px monospace";
      ctx.fillText(`CCTV RT 04: ${name}`, 35, 50);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "16px monospace";
      ctx.fillText(`${location} | ${currentTimeStr}`, 35, 78);

      const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      const link = document.createElement("a");
      const safeName = name.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
      link.download = `snapshot_${safeName}_${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();

      setSnapshotSuccess(true);
      setTimeout(() => setSnapshotSuccess(false), 2500);
    } catch (e) {
      alert("Snapshot tidak dapat diambil (CORS proteksi URL video).");
    }
  };

  return (
    <div
      ref={containerRef}
      className={`group relative rounded-2xl overflow-hidden bg-black border transition-all flex flex-col justify-between select-none ${
        isFocused
          ? "border-violet-500 shadow-[0_0_25px_rgba(139,92,246,0.35)]"
          : "border-white/10 hover:border-white/30 shadow-xl"
      } ${isFullscreen ? "rounded-none w-screen h-screen" : "aspect-video"}`}
    >
      <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-slate-950">
        {status === "OFFLINE" ? (
          <div className="flex flex-col items-center justify-center p-6 text-center text-white/50 space-y-2">
            <AlertTriangle className="w-10 h-10 text-amber-500 animate-pulse" />
            <p className="text-sm font-bold text-white/80">Kamera Sedang Offline</p>
            <p className="text-xs text-white/40">Periksa sambungan daya atau kabel jaringan IP Camera</p>
          </div>
        ) : type === "embed" ? (
          <iframe
            src={streamUrl}
            title={name}
            className="w-full h-full border-0 pointer-events-auto"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            ref={videoRef}
            playsInline
            autoPlay
            muted={isMuted}
            loop
            crossOrigin="anonymous"
            className="w-full h-full object-cover"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        )}
      </div>

      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] opacity-40" />

      <div className="relative z-10 p-3 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
              status === "ONLINE"
                ? "bg-red-600 text-white shadow-lg shadow-red-600/40"
                : "bg-slate-700 text-white/70"
            }`}
          >
            {status === "ONLINE" && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
            {status === "ONLINE" ? "LIVE" : "OFFLINE"}
          </span>
          <div className="bg-black/60 px-2 py-0.5 rounded text-[11px] font-bold text-white/90 backdrop-blur-sm truncate max-w-[180px] sm:max-w-[240px]">
            {name}
          </div>
        </div>

        <div className="bg-black/70 px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-mono font-bold text-amber-300 border border-white/10 backdrop-blur-sm tracking-wider">
          {currentTimeStr}
        </div>
      </div>

      {snapshotSuccess && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 pointer-events-none">
          <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce">
            <Camera className="w-4 h-4" />
            Foto Snapshot Berhasil Diunduh!
          </div>
        </div>
      )}

      <div className="relative z-10 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-center justify-between opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="text-[11px] text-white/80 font-medium truncate drop-shadow-md">
          📍 {location}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={captureSnapshot}
            title="Ambil Foto Snapshot Kamera"
            className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white/80 hover:text-white border border-white/20 transition-all cursor-pointer backdrop-blur-sm active:scale-95"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>

          {type !== "embed" && (
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.muted = !isMuted;
                  setIsMuted(!isMuted);
                }
              }}
              title={isMuted ? "Aktifkan Suara" : "Matikan Suara"}
              className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white/80 hover:text-white border border-white/20 transition-all cursor-pointer backdrop-blur-sm active:scale-95"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (videoRef.current) {
                videoRef.current.load();
                videoRef.current.play().catch(() => {});
              }
            }}
            title="Muat Ulang Streaming"
            className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white/80 hover:text-white border border-white/20 transition-all cursor-pointer backdrop-blur-sm active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
            className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white/80 hover:text-white border border-white/20 transition-all cursor-pointer backdrop-blur-sm active:scale-95"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## 5. Komponen Modal Tambah & Edit Kamera (`src/components/cctv/CCTVModal.tsx`)

Menyediakan antarmuka pop-up bagi pengurus RT untuk menambahkan link streaming CCTV baru, mengatur lokasi, dan memilih format (HLS, MP4, Embed YouTube).

---

## 6. Halaman Utama Pemantauan CCTV (`src/components/views/CCTVView.tsx`)

Menyediakan tampilan dashboard CCTV multi-channel:
- Pilihan mode tampilan: **Grid 2x2** atau **Fokus 1 Kamera**.
- Pencarian berdasarkan nama kamera atau nama jalan/lokasi.
- Kontrol manajemen (Edit & Hapus) bagi akun admin.

---

## 7. Server Route & Autoseed Bawaan (`src/app/dashboard/cctv/page.tsx`)

Secara otomatis menyediakan 4 channel kamera CCTV awal untuk RT 04 jika tabel database masih kosong:
1. **Kamera 01:** Gerbang Utama Masuk RT 04
2. **Kamera 02:** Pos Keamanan Satpam Terpadu 24 Jam
3. **Kamera 03:** Balai Warga & Taman Terbuka
4. **Kamera 04:** Pertigaan Jalan Utama Blok A & B

---

## 8. API Endpoints CCTV (`src/app/api/cctv/route.ts` & `[id]/route.ts`)

- `GET /api/cctv`: Mengambil seluruh daftar kamera aktif yang tersimpan.
- `POST /api/cctv`: Menyimpan kamera baru ke basis data.
- `PUT /api/cctv/:id`: Memperbarui data kamera.
- `DELETE /api/cctv/:id`: Menghapus kamera dari pemantauan.

---

## 9. Navigasi Menu Sidebar (`src/components/layout/Sidebar.tsx`)

Ditambahkan item navigasi baru:
```typescript
{ id: "cctv", label: "CCTV Lingkungan", icon: Video, href: "/dashboard/cctv" },
```
Tampil secara konsisten di desktop maupun mobile sidebar.

