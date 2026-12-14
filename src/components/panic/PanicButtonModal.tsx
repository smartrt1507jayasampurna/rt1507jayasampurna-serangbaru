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
import { useIdentity } from "@/lib/useIdentity";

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
  const identity = useIdentity();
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
          namaPelapor: userName || `Warga ${identity.rt_name}`,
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
      <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 print-hidden">
        <motion.button
          onClick={handleOpen}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          title="Tombol Darurat (Panic Button)"
          className="relative flex flex-col items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-red-600 via-red-500 to-rose-500 text-white font-black shadow-[0_8px_28px_rgba(239,68,68,0.55)] border-4 border-white/80 hover:border-white transition-all group"
        >
          {/* Gelombang denyut lingkaran ganda */}
          <span className="absolute -inset-1.5 rounded-full bg-red-500 opacity-50 animate-ping -z-10" />
          <span className="absolute -inset-3 rounded-full bg-red-500/25 animate-pulse -z-20" />
          
          <Siren className="w-6 h-6 sm:w-8 sm:h-8 animate-pulse text-white drop-shadow-md group-hover:scale-110 transition-transform" />
          <span className="text-[9px] sm:text-[11px] font-black tracking-widest uppercase mt-0.5 drop-shadow">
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
                    <h3 className="font-black text-lg tracking-wide uppercase">Bantuan Darurat {identity.rt_name}</h3>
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
                  /* Tampilan Sukses & Opsi Kirim WhatsApp */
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
                  /* Layar Hitungan Mundur (Bisa Dibatalkan) */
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
                  /* Form Input Darurat */
                  <>
                    {/* Pilih Kategori */}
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

                    {/* Alamat / Rumah */}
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

                    {/* GPS Lokasi HP */}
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

                    {/* Kontak / No HP */}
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

                    {/* Keterangan */}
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

                    {/* Tombol Kirim */}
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

