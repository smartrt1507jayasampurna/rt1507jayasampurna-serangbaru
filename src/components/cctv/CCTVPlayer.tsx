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
  Play,
} from "lucide-react";
import { useIdentity } from "@/lib/useIdentity";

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
  onFocus,
}: CCTVPlayerProps) {
  const identity = useIdentity();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState("");
  const [snapshotSuccess, setSnapshotSuccess] = useState(false);

  // Realtime CCTV OSD Timestamp clock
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

  // Inisialisasi Player (HLS / Native Video)
  useEffect(() => {
    if (!videoRef.current || status === "OFFLINE" || type === "embed") return;

    let hlsInstance: any = null;
    setHasError(false);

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

          hls.on(Hls.Events.ERROR, (_event: any, data: any) => {
            if (data.fatal) {
              switch (data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                  hls.startLoad();
                  break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                  hls.recoverMediaError();
                  break;
                default:
                  hls.destroy();
                  setHasError(true);
                  break;
              }
            }
          });
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          // Native HLS (Safari iOS / macOS)
          video.src = streamUrl;
          video.play().catch(() => {});
          setIsPlaying(true);
        } else {
          // Direct MP4 / WebM stream
          video.src = streamUrl;
          video.play().catch(() => {});
          setIsPlaying(true);
        }
      } catch (err) {
        // Fallback standard video
        video.src = streamUrl;
        video.play().catch(() => {});
      }
    };

    initHls();

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    };
  }, [streamUrl, status, type]);

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Tangkap Layar (Snapshot)
  const captureSnapshot = () => {
    if (!videoRef.current) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 1280;
      canvas.height = videoRef.current.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Draw video frame
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      // Draw CCTV OSD Watermark on image
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(20, 20, 420, 75);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px monospace";
      ctx.fillText(`CCTV ${identity.rt_name}: ${name}`, 35, 50);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "16px monospace";
      ctx.fillText(`${location} | ${currentTimeStr}`, 35, 78);

      // Trigger download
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
      {/* 1. LAYER VIDEO / IFRAME */}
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

      {/* Grid Scanline Overlay Effect untuk Nuansa Real CCTV Monitor */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] opacity-40" />

      {/* 2. OSD HEADER (Nama Kamera, Lokasi, Live Indicator, Clock) */}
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

        {/* Timestamp Jam Digital CCTV */}
        <div className="bg-black/70 px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-mono font-bold text-amber-300 border border-white/10 backdrop-blur-sm tracking-wider">
          {currentTimeStr}
        </div>
      </div>

      {/* Notifikasi Snapshot Sukses */}
      {snapshotSuccess && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 pointer-events-none">
          <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce">
            <Camera className="w-4 h-4" />
            Foto Snapshot Berhasil Diunduh!
          </div>
        </div>
      )}

      {/* 3. OSD FOOTER & CONTROLS */}
      <div className="relative z-10 px-3 py-2.5 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex items-center justify-between gap-2 opacity-95 sm:opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="text-[11px] text-white/90 font-medium truncate drop-shadow-md min-w-0 flex-1">
          📍 {location}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          {/* Snapshot Button */}
          <button
            type="button"
            onClick={captureSnapshot}
            title="Ambil Foto Snapshot Kamera"
            className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white/80 hover:text-white border border-white/20 transition-all cursor-pointer backdrop-blur-sm active:scale-95"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>

          {/* Mute/Unmute */}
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

          {/* Reload Stream */}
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

          {/* Fullscreen Button */}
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

