"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Siren, Phone, MapPin, CheckCircle, Volume2, VolumeX, Bell, BellRing, Clock } from "lucide-react";
import { generateWhatsAppLink } from "@/lib/whatsapp";
import { useIdentity } from "@/lib/useIdentity";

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
  const identity = useIdentity();
  const identityRef = useRef(identity);
  useEffect(() => {
    identityRef.current = identity;
  }, [identity]);

  const [activeAlerts, setActiveAlerts] = useState<AlertItem[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const lastNotifiedIdRef = useRef<string | null>(null);

  // Periksa izin notifikasi browser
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
          const curId = identityRef.current;
          new Notification(`🔔 Notifikasi Darurat ${curId.app_title} Aktif!`, {
            body: "HP Anda kini akan menerima peringatan darurat secara langsung.",
            icon: curId.logo_url || "/images/logo-rt.png",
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

          // Kirim Web Notification ke OS/layar HP jika diizinkan
          const latest = data[0];
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted" &&
            lastNotifiedIdRef.current !== latest.id
          ) {
            lastNotifiedIdRef.current = latest.id;
            try {
              const curId = identityRef.current;
              new Notification(`🚨 DARURAT: ${latest.kategori} - ${curId.rt_name}`, {
                body: `${latest.namaPelapor} (${latest.lokasi})\n${latest.keterangan || "Butuh pertolongan segera!"}`,
                icon: curId.logo_url || "/images/logo-rt.png",
                badge: curId.logo_url || "/images/logo-rt.png",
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
      {/* Banner Izin Notifikasi Layar untuk Pengurus jika belum diaktifkan */}
      {userRole === "admin" && notifPermission === "default" && (
        <div className="bg-[#1E1B4B] border-b border-indigo-400/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-white shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <BellRing className="w-4 h-4 text-sky-300 animate-pulse shrink-0" />
            <span className="leading-snug">
              Aktifkan notifikasi layar HP agar sirine darurat berbunyi langsung di layar kunci ponsel Anda.
            </span>
          </div>
          <button
            onClick={requestNotificationPermission}
            className="px-4 py-1.5 bg-[#2563EB] hover:bg-blue-500 rounded-full font-bold text-xs text-white transition-all shrink-0 whitespace-nowrap shadow-sm"
          >
            Izinkan Notifikasi
          </button>
        </div>
      )}

      {/* Banner Peringatan Darurat Aktif */}
      <AnimatePresence>
        {activeAlerts.length > 0 && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className={`w-full border-b-2 text-white relative z-30 transition-colors ${
              activeAlerts[0]?.status === "DITANGANI"
                ? "bg-amber-600 border-amber-400 shadow-[0_5px_25px_rgba(245,158,11,0.5)]"
                : "bg-red-600 border-red-400 shadow-[0_5px_25px_rgba(239,68,68,0.5)]"
            }`}
          >
            {(() => {
              const current = activeAlerts[0];
              const isHandling = current.status === "DITANGANI";
              const mapsUrl = current.gpsCoords ? `https://maps.google.com/?q=${current.gpsCoords}` : null;
              const waContactUrl = current.noHp
                ? generateWhatsAppLink(
                    current.noHp,
                    `Halo Sdr/i ${current.namaPelapor}, kami dari Pengurus ${identity.rt_name} / Keamanan telah menerima sinyal darurat Anda. Mohon tunggu, bantuan sedang menuju lokasi.`
                  )
                : `https://wa.me/?text=${encodeURIComponent(
                    `Halo ${current.namaPelapor}, kami dari Pengurus ${identity.rt_name} merespons sinyal darurat Anda (${current.kategori}).`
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
