"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, X, Send, CheckCircle, AlertCircle } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import { useIdentity } from "@/lib/useIdentity";
import {
  formatKopPemerintah,
  formatKopWilayah,
  formatSuratCityName,
  formatSuratWilayahPhrase,
} from "@/lib/identity-types";

const SURAT_TYPES = [
  {
    id: "pengantar",
    label: "Surat Pengantar RT/RW",
    desc: "Untuk keperluan pembuatan KTP, KK, SKCK, dll.",
    color: "from-blue-500 to-indigo-600",
    fields: [
      { key: "nama", label: "Nama Lengkap", type: "text" },
      { key: "ttl", label: "Tempat, Tanggal Lahir", type: "text" },
      { key: "jk", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "nik", label: "No. KTP / NIK", type: "text" }, // Changed to text to support validation
      { key: "kewarganegaraan", label: "Kewarganegaraan", type: "select", options: ["WNI", "WNA"] },
      { key: "agama", label: "Agama", type: "select", options: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] },
      { key: "alamat", label: "Alamat", type: "textarea" },
      { key: "keperluan", label: "Keperluan", type: "text" },
    ],
  },
  {
    id: "domisili",
    label: "Surat Keterangan Domisili",
    desc: "Keterangan tempat tinggal resmi di wilayah RT.",
    color: "from-emerald-500 to-teal-600",
    fields: [
      { key: "nama", label: "Nama Lengkap", type: "text" },
      { key: "ttl", label: "Tempat, Tanggal Lahir", type: "text" },
      { key: "jk", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "nik", label: "No. KTP / NIK", type: "text" },
      { key: "kewarganegaraan", label: "Kewarganegaraan", type: "select", options: ["WNI", "WNA"] },
      { key: "agama", label: "Agama", type: "select", options: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] },
      { key: "pekerjaan", label: "Pekerjaan", type: "text" },
      { key: "alamatAsal", label: "Alamat asal", type: "textarea" },
      { key: "alamatDomisili", label: "Alamat Domisili Saat Ini", type: "textarea" },
    ],
  },
  {
    id: "usaha",
    label: "Surat Keterangan Usaha",
    desc: "Keterangan menjalankan usaha di wilayah RT.",
    color: "from-amber-500 to-orange-600",
    fields: [
      { key: "nama", label: "Nama Lengkap", type: "text" },
      { key: "ttl", label: "Tempat, Tanggal Lahir", type: "text" },
      { key: "jk", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "nik", label: "No. KTP / NIK", type: "text" },
      { key: "kewarganegaraan", label: "Kewarganegaraan", type: "select", options: ["WNI", "WNA"] },
      { key: "agama", label: "Agama", type: "select", options: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] },
      { key: "pekerjaan", label: "Pekerjaan", type: "text" },
      { key: "alamat", label: "Alamat", type: "textarea" },
      { key: "jenisUsaha", label: "Jenis Usaha", type: "text" },
      { key: "alamatUsaha", label: "Alamat Tempat Usaha", type: "textarea" },
    ],
  },
  {
    id: "pindah",
    label: "Surat Keterangan Pindah",
    desc: "Keterangan pindah domisili keluar wilayah RT.",
    color: "from-rose-500 to-pink-600",
    fields: [
      { key: "nama", label: "Nama Lengkap", type: "text" },
      { key: "ttl", label: "Tempat, Tanggal Lahir", type: "text" },
      { key: "jk", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "nik", label: "No. KTP / NIK", type: "text" },
      { key: "kewarganegaraan", label: "Kewarganegaraan", type: "select", options: ["WNI", "WNA"] },
      { key: "agama", label: "Agama", type: "select", options: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] },
      { key: "pekerjaan", label: "Pekerjaan", type: "text" },
      { key: "alamatAsal", label: "Alamat Asal", type: "textarea" },
      { key: "pindahKe", label: "Pindah ke", type: "textarea" },
    ],
  },
  {
    id: "kematian",
    label: "Surat Keterangan Kematian",
    desc: "Keterangan atas meninggalnya seseorang di wilayah RT.",
    color: "from-slate-700 to-slate-900",
    fields: [
      { key: "nama", label: "Nama", type: "text" },
      { key: "ttl", label: "Tempat, Tanggal Lahir", type: "text" },
      { key: "jk", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "noKtp", label: "No. KTP", type: "text" },
      { key: "agama", label: "Agama", type: "select", options: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] },
      { key: "alamat", label: "Alamat", type: "textarea" },
      { key: "hariTanggal", label: "Hari / Tanggal", type: "text" },
      { key: "jam", label: "Jam", type: "text" },
    ],
  },
  {
    id: "tidak-mampu",
    label: "Surat Keterangan Tidak Mampu",
    desc: "Keterangan warga dari keluarga tidak mampu.",
    color: "from-cyan-700 to-blue-800",
    fields: [
      { key: "nama", label: "Nama Lengkap", type: "text" },
      { key: "ttl", label: "Tempat tanggal lahir", type: "text" },
      { key: "jk", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "noKtp", label: "No. KTP", type: "text" },
      { key: "agama", label: "Agama", type: "select", options: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] },
      { key: "pekerjaan", label: "Pekerjaan", type: "text" },
      { key: "alamat", label: "Alamat", type: "textarea" },
      { key: "keperluan", label: "Dipergunakan Untuk", type: "text" },
    ],
  },
  {
    id: "nikah",
    label: "Surat Pengantar Nikah",
    desc: "Keterangan pengantar untuk mengurus pernikahan.",
    color: "from-pink-500 to-rose-600",
    fields: [
      { key: "nama", label: "Nama Lengkap", type: "text" },
      { key: "nik", label: "NIK", type: "text" },
      { key: "ttl", label: "Tempat, Tanggal Lahir", type: "text" },
      { key: "jk", label: "Jenis Kelamin", type: "select", options: ["Laki-laki", "Perempuan"] },
      { key: "agama", label: "Agama", type: "select", options: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] },
      { key: "pekerjaan", label: "Pekerjaan", type: "text" },
      { key: "alamat", label: "Alamat", type: "textarea" },
    ],
  },
];

export default function SuratView({ initialType }: { initialType?: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const identity = useIdentity();
  const userName = session?.user?.name || "";

  const [selectedType, setSelectedType] = useState<typeof SURAT_TYPES[0] | null>(() => {
    if (initialType) {
      return SURAT_TYPES.find(t => t.id === initialType) || null;
    }
    return null;
  });
  const [form, setForm] = useState<Record<string, string>>(() => {
    if (initialType) {
      const type = SURAT_TYPES.find(t => t.id === initialType);
      if (type) {
        const initial: Record<string, string> = {};
        type.fields.forEach(f => { initial[f.key] = ""; });
        return initial;
      }
    }
    return {};
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const handleOpen = (type: typeof SURAT_TYPES[0]) => {
    setSelectedType(type);
    setShowPreview(false);
    const initial: Record<string, string> = {};
    type.fields.forEach(f => { initial[f.key] = ""; });
    setForm(initial);
  };

  const handleSubmit = async () => {
    if (!selectedType) return;
    
    console.log("DEBUG: handleSubmit started", { type: selectedType.label, form });
    
    // Validation
    const allFilled = selectedType.fields.every(f => {
      const val = form[f.key];
      return val !== undefined && val !== null && String(val).trim() !== "";
    });
    
    if (!allFilled) {
      alert("Mohon lengkapi semua kolom isian sebelum mengirim pengajuan.");
      return;
    }

    // NIK validation (17 digits)
    const nikField = selectedType.fields.find(f => f.key === "nik" || f.key === "noKtp");
    if (nikField) {
      const nikValue = String(form[nikField.key] || "");
      if (nikValue.length !== 16 || !/^\d+$/.test(nikValue)) {
        alert("NIK / No. KTP harus berupa angka sebanyak 16 digit.");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/surat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: selectedType.label,
          pemohon: form.nama || userName,
          formData: form,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        console.error("DEBUG: POST failed", errData);
        throw new Error(errData.error || "Gagal mengirim pengajuan");
      }

      console.log("DEBUG: POST successful", await res.clone().json());

      setSelectedType(null);
      setSuccess(true);
      router.refresh(); 
      setTimeout(() => {
        setSuccess(false);
        router.push("/dashboard/surat/dokumentasi");
      }, 1500);
    } catch (err: any) {
      console.error("DEBUG: handleSubmit error", err);
      alert(`Error: ${err.message}`);
    } finally { setLoading(false); }
  };

  const inputClass = "glass-input w-full px-5 py-3.5 rounded-2xl text-base";
  const labelClass = "block text-sm font-medium mb-1.5 text-white/80";

  if (!mounted) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/20"></div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Layanan Surat</h2>
        <p className="text-white/50 text-sm mt-1">Pilih jenis surat yang ingin diajukan</p>
      </div>

      {/* Success Toast */}
      <AnimatePresence>
        {success && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 p-4 rounded-xl bg-green-500/20 border border-green-500/30 text-green-300">
            <CheckCircle size={20} />
            <p className="text-sm font-medium">Pengajuan surat berhasil dikirim! Silakan tunggu persetujuan admin.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Surat Type Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SURAT_TYPES.map(type => (
          <motion.div key={type.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <GlassCard className="cursor-pointer hover:border-white/20 transition-all" onClick={() => handleOpen(type)}>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${type.color} flex items-center justify-center mb-3`}>
                <FileText size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-base">{type.label}</h3>
              <p className="text-white/50 text-sm mt-1">{type.desc}</p>
              <button 
                onClick={(e) => { e.stopPropagation(); handleOpen(type); }}
                className={`mt-5 w-full py-3.5 rounded-2xl text-base font-bold bg-gradient-to-r ${type.color} text-white transition-all shadow-lg active:scale-95`}
              >
                Ajukan Sekarang
              </button>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* Modal Form Surat & Preview */}
      <AnimatePresence>
        {selectedType && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
            onClick={() => setSelectedType(null)}
          >
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              className="glass-card w-full max-w-[95vw] max-h-[95vh] overflow-hidden p-0 flex flex-col" onClick={e => e.stopPropagation()}>
              
              {/* Toolbar */}
              <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5 shrink-0 print:hidden">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${selectedType.color} flex items-center justify-center`}>
                    <FileText size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{selectedType.label}</h3>
                    <p className="text-white/50 text-xs">{selectedType.desc}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {(session?.user as any)?.role !== "warga" && (
                    <button 
                      onClick={() => {
                        const allFilled = selectedType.fields.every(f => form[f.key] && form[f.key].trim() !== "");
                        if (!allFilled) {
                          alert("Mohon lengkapi semua kolom isian sebelum mencetak surat.");
                          return;
                        }
                        window.print();
                      }} 
                      className="px-5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-sm font-bold hover:bg-emerald-500/30 transition-all flex items-center gap-2"
                    >
                      Cetak Surat
                    </button>
                  )}
                  {/* Removed duplicate submit button from header to avoid conflicts */}
                  <button onClick={() => setSelectedType(null)} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors ml-2">
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
                {/* Column 1: Input Form */}
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
                    className="w-full md:w-1/3 min-h-0 p-6 overflow-y-auto border-r border-white/10 bg-white/5 print:hidden space-y-5"
                  >
                    <h4 className="text-sm font-bold uppercase tracking-wider text-white/40 mb-6">Informasi Pemohon</h4>
                    <div className="space-y-5">
                      {selectedType.fields.map(field => (
                        <div key={field.key}>
                          <label className={labelClass}>{field.label}</label>
                          {field.type === "textarea" ? (
                            <textarea className={`${inputClass} resize-none text-sm`} rows={3} value={form[field.key] || ""} onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))} placeholder={`Masukkan ${field.label}...`} />
                          ) : field.type === "select" ? (
                            <select className={`${inputClass} text-sm`} value={form[field.key] || ""} onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}>
                              <option value="">Pilih {field.label}</option>
                              {(field as any).options?.map((opt: string) => (
                                <option key={opt} value={opt} className="bg-slate-900">{opt}</option>
                              ))}
                            </select>
                          ) : (
                            <input type={field.type} className={`${inputClass} text-sm`} value={form[field.key] || ""} onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))} placeholder={`Masukkan ${field.label}...`} />
                          )}
                        </div>
                      ))}
                    </div>
                    
                    <button 
                      type="submit" 
                      disabled={loading}
                      className={`w-full mt-8 py-4 rounded-2xl text-base font-bold bg-gradient-to-r ${selectedType.color} text-white shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all disabled:opacity-50`}
                    >
                      {loading ? "Sedang Mengirim..." : "Kirim Pengajuan Sekarang"}
                    </button>

                    <div className="mt-8 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs leading-relaxed">
                      <p className="font-bold mb-1 italic">💡 Tips:</p>
                      Isi data dengan benar sesuai KTP. Perubahan data pada kolom kiri akan langsung terupdate pada pratinjau surat di sebelah kanan.
                    </div>
                  </form>

                {/* Column 2: Real-time Preview */}
                <div className="flex-1 bg-gray-100 overflow-y-auto p-4 md:p-12 print:bg-white print:p-0">
                  <div className={`min-w-[700px] max-w-4xl bg-white text-black mx-auto shadow-2xl p-12 print:shadow-none print:min-w-full print:p-0 ${["usaha", "pindah"].includes(selectedType.id) ? "font-sans" : "font-serif"}`}>
                    {/* Header Surat */}
                    <div className="flex items-center gap-4 border-b-2 border-blue-400 pb-4 mb-6">
                      {identity.kop_logo_url && (
                        <img
                          src={identity.kop_logo_url}
                          alt="Logo Kop Surat"
                          className="h-[75px] w-[75px] object-contain shrink-0"
                        />
                      )}
                      <div className="flex-1 text-center font-bold text-[14pt] leading-tight uppercase">
                        {formatKopPemerintah(identity.kota_kabupaten) && (
                          <p>{formatKopPemerintah(identity.kota_kabupaten)}</p>
                        )}
                        <p>{identity.rt_name} {identity.rw_name}</p>
                        {formatKopWilayah(identity.wilayah_name, identity.kecamatan) && (
                          <p>{formatKopWilayah(identity.wilayah_name, identity.kecamatan)}</p>
                        )}
                        {identity.kodepos.trim() && <p>{identity.kodepos.trim()}</p>}
                      </div>
                      {identity.kop_logo_url && <div className="w-[75px] shrink-0" />}
                    </div>

                    {/* Body Surat */}
                    <div className="space-y-4 text-lg leading-relaxed">
                      <div className="text-center mb-6">
                        <h3 className="text-[14pt] font-bold underline uppercase tracking-wide">{selectedType.label}</h3>
                        <p className="mt-1 font-sans text-base">{["usaha", "pindah"].includes(selectedType.id) ? "No :" : "Nomor :"} ......................................../20</p>
                      </div>

                      <p>
                        Yang bertanda tangan dibawah ini, pengurus {formatSuratWilayahPhrase(identity)}, menerangkan bahwa :
                      </p>

                      {selectedType.id === "kematian" ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-4">
                            {selectedType.fields.slice(0, 6).map(f => (
                              <div key={f.key} className="contents">
                                <div className="font-semibold">{f.label}</div>
                                <div>:</div>
                                <div className="border-b border-dotted border-gray-400 min-h-[28px] font-medium">
                                  {form[f.key] || "................................................"}
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <p>
                            Adalah benar warga kami dilingkungan {formatSuratWilayahPhrase(identity, { kelurahanPrefix: false })}, yang telah <i className="font-bold">meninggal dunia</i> pada :
                          </p>

                          <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-4">
                            {selectedType.fields.slice(6).map(f => (
                              <div key={f.key} className="contents">
                                <div className="font-semibold">{f.label}</div>
                                <div>:</div>
                                <div className="border-b border-dotted border-gray-400 min-h-[28px] font-medium">
                                  {form[f.key] || "................................................"}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : selectedType.id === "tidak-mampu" ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-4">
                            {selectedType.fields.slice(0, 7).map(f => (
                              <div key={f.key} className="contents">
                                <div className="font-semibold">{f.label}</div>
                                <div>:</div>
                                <div className="border-b border-dotted border-gray-400 min-h-[28px] font-medium">
                                  {form[f.key] || "................................................"}
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <p>
                            Menerangkan bahwa nama tersebut adalah warga dari <i className="font-bold">keluarga yang tidak mampu</i>, Surat Keterangan Tidak Mampu ini dipergunakan untuk :
                          </p>

                          <div className="text-center py-4 border-b border-dotted border-gray-400 mx-20 font-bold">
                            {form.keperluan || "..........................................................................."}
                          </div>
                        </div>
                      ) : selectedType.id === "usaha" ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-4">
                            {selectedType.fields.slice(0, 8).map(f => (
                              <div key={f.key} className="contents">
                                <div className="">{f.label === "Nama Lengkap" ? "Nama" : f.label}</div>
                                <div>:</div>
                                <div className="min-h-[28px]">
                                  {form[f.key] || "................................................"}
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <p>
                            Menerangkan bahwa yang bersangkutan benar memiliki usaha sebagai berikut :
                          </p>

                          <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-4">
                            {selectedType.fields.slice(8).map(f => (
                              <div key={f.key} className="contents">
                                <div className="">{f.label === "Alamat Tempat Usaha" ? "Alamat" : f.label}</div>
                                <div>:</div>
                                <div className="min-h-[28px]">
                                  {form[f.key] || "................................................"}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : selectedType.id === "pindah" ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-4">
                            {selectedType.fields.slice(0, 8).map(f => (
                              <div key={f.key} className="contents">
                                <div className="">{f.label === "Nama Lengkap" ? "Nama" : f.label}</div>
                                <div>:</div>
                                <div className="min-h-[28px]">
                                  {form[f.key] || "................................................"}
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-4 mt-12">
                            {selectedType.fields.slice(8).map(f => (
                              <div key={f.key} className="contents">
                                <div className="">{f.label}</div>
                                <div>:</div>
                                <div className="min-h-[28px]">
                                  {form[f.key] || "................................................"}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-[200px_20px_1fr] gap-y-3 px-8 my-8">
                          {selectedType.fields.map(f => (
                            <div key={f.key} className="contents">
                              <div className="font-semibold">{f.label}</div>
                              <div>:</div>
                              <div className="border-b border-dotted border-gray-400 min-h-[28px] font-medium">
                                {form[f.key] || "................................................"}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div>
                        {selectedType.id === "pengantar" && <p>Demikian surat pengantar ini diberikan untuk dapat dipergunakan sebagaimana mestinya.</p>}
                        {selectedType.id === "domisili" && (
                          <div className="mt-8 space-y-2">
                            <p>Menerangkan bahwa yang bersangkutan benar berdomisili dilingkungan {formatSuratWilayahPhrase(identity, { kelurahanPrefix: false })}.</p>
                            <p>Surat keterangan domisili ini berlaku selama 3 (tiga) bulan sejak surat ini diterbitkan.</p>
                            <p>Demikian surat keterangan ini dibuat dengan sebenarnya.</p>
                          </div>
                        )}
                        {selectedType.id === "usaha" && <p>Demikian surat keterangan usaha ini dibuat dengan sebenarnya, yang <b>bukan merupakan Surat Izin Usaha</b>, dan dapat dipergunakan sebagaimana mestinya.</p>}
                        {selectedType.id === "pindah" && <p>Demikian surat keterangan pindah ini dibuat dengan sebenarnya, dan dapat dipergunakan sebagaimana mestinya.</p>}
                        {["kematian", "tidak-mampu"].includes(selectedType.id) && <p>Demikian surat keterangan ini dibuat dengan sebenarnya.</p>}
                        {!["pengantar", "domisili", "usaha", "pindah", "kematian", "tidak-mampu"].includes(selectedType.id) && <p>Demikian agar segenap pihak yang berwenang di harap maklum, dan dapat memberikan bantuan sesuai dengan keperluannya.</p>}
                      </div>

                      <div className="mt-12">
                        <p className="text-right mr-10 mb-10">
                          {formatSuratCityName(identity.kota_kabupaten) ? `${formatSuratCityName(identity.kota_kabupaten)}, ` : ""}............................................ 20
                        </p>
                        {["kematian", "tidak-mampu", "domisili", "usaha", "pindah"].includes(selectedType.id) ? (
                          <div className="grid grid-cols-3 text-center text-base">
                            <div className="flex flex-col items-center">
                              <p>Pemohon,</p>
                              <div className="h-24"></div>
                              <p className="font-bold uppercase">( {form.nama || "............................."} )</p>
                            </div>
                            <div className="flex flex-col items-center">
                              <p>Ketua {identity.rt_name}</p>
                              <div className="h-24"></div>
                              <p className="font-bold uppercase">( ............................. )</p>
                            </div>
                            <div className="flex flex-col items-center">
                              <p>Ketua {identity.rw_name}</p>
                              <div className="h-24"></div>
                              <p className="font-bold uppercase">( ............................. )</p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-end mr-10 space-y-20">
                            <div className="text-center">
                              <p>Ketua {identity.rt_name} / {identity.rw_name}</p>
                            </div>
                            <p className="font-bold underline uppercase">( ............................. )</p>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Footer / Watermark (Optional) */}
                    <div className="mt-20 pt-4 border-t border-gray-100 text-[10px] text-gray-400 text-right font-sans print:hidden">
                      Dicetak secara sistem melalui Aplikasi {identity.app_title} - {mounted ? new Date().toLocaleString('id-ID') : "..."}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
