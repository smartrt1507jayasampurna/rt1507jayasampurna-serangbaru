"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, Printer, FileText, Send } from "lucide-react";
import { formatSuratNotification, generateWhatsAppLink } from "@/lib/whatsapp";
import { useIdentity } from "@/lib/useIdentity";
import {
  escapeHtml,
  formatKopKecamatanKota,
  formatKopPemerintah,
  formatKopWilayah,
  formatSuratCityName,
  formatSuratWilayahPhrase,
} from "@/lib/identity-types";

interface SuratRequest {
  id: string;
  noSurat: string;
  type: string;
  status: string;
  pemohon: string;
  tanggal: string;
  waktu: string;
  formData: Record<string, string>;
}

interface Props {
  surat: SuratRequest;
  isAdmin: boolean;
  onClose: () => void;
  onApprove: (id: string, noSurat: string) => Promise<void>;
  onUpdate?: () => Promise<void>;
}

export default function SuratDetailModal({ surat, isAdmin, onClose, onApprove, onUpdate }: Props) {
  const router = useRouter();
  const identity = useIdentity();
  const [noSurat, setNoSurat] = useState(surat.noSurat || "");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const handleApprove = async () => {
    setLoading(true);
    try {
      await onApprove(surat.id, noSurat);
      if (onUpdate) await onUpdate();
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!window.confirm("Apakah Anda yakin ingin menolak pengajuan ini?")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/surat/${surat.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Ditolak" }),
      });
      if (res.ok) {
        onClose();
        if (onUpdate) await onUpdate();
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    
    const today = new Date();
    const dateStr = today.toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' });
    const kopPemerintah = formatKopPemerintah(identity.kota_kabupaten);
    const kopWilayah = formatKopWilayah(identity.wilayah_name, identity.kecamatan);
    const kopKodepos = (identity.kodepos || "").trim();
    const cityName = formatSuratCityName(identity.kota_kabupaten);
    const openingWilayah = formatSuratWilayahPhrase(identity);
    const inlineWilayah = formatSuratWilayahPhrase(identity, { kelurahanPrefix: false });
    const kopLogoUrl = identity.kop_logo_url || "";
    const kopHeaderHtml = kopLogoUrl
      ? `
        <table style="width: 100%; border-bottom: 2px solid #3b82f6; margin-bottom: 15px; padding-bottom: 8px; border-collapse: collapse;">
          <tr>
            <td style="width: 90px; text-align: left; vertical-align: middle;">
              <img src="${escapeHtml(kopLogoUrl)}" style="height: 70px; width: 70px; object-fit: contain;" alt="Logo Kop Surat" />
            </td>
            <td style="text-align: center; vertical-align: middle; font-weight: bold; font-size: 14pt; line-height: 1.2; text-transform: uppercase;">
              ${kopPemerintah ? `<p style="margin: 0;">${escapeHtml(kopPemerintah)}</p>` : ""}
              <p style="margin: 0;">${escapeHtml(identity.rt_name)} ${escapeHtml(identity.rw_name)}</p>
              ${kopWilayah ? `<p style="margin: 0;">${escapeHtml(kopWilayah)}</p>` : ""}
              ${kopKodepos ? `<p style="margin: 0;">${escapeHtml(kopKodepos)}</p>` : ""}
            </td>
            <td style="width: 90px;"></td>
          </tr>
        </table>
      `
      : `
        <div style="width: 100%; border-bottom: 2px solid #3b82f6; margin-bottom: 15px; padding-bottom: 8px; text-align: center; font-weight: bold; font-size: 14pt; line-height: 1.2; text-transform: uppercase;">
          ${kopPemerintah ? `<p style="margin: 0;">${escapeHtml(kopPemerintah)}</p>` : ""}
          <p style="margin: 0;">${escapeHtml(identity.rt_name)} ${escapeHtml(identity.rw_name)}</p>
          ${kopWilayah ? `<p style="margin: 0;">${escapeHtml(kopWilayah)}</p>` : ""}
          ${kopKodepos ? `<p style="margin: 0;">${escapeHtml(kopKodepos)}</p>` : ""}
        </div>
      `;
    
    const html = `
      <!DOCTYPE html><html><head><title>${escapeHtml(surat.type)}</title>
      <style>
        @page { margin: 1.5cm; }
        body { font-family: ${surat.type.toLowerCase().includes("usaha") || surat.type.toLowerCase().includes("pindah") ? '"Arial", sans-serif' : '"Times New Roman", Times, serif'}; color: #000; background: #fff; padding: 0; margin: 0; line-height: 1.3; }
        
        .title { text-align: center; margin: 20px 0; width: 100%; display: block; }
        .title h3 { text-decoration: underline; margin-bottom: 5px; font-size: 14pt; font-weight: bold; text-transform: uppercase; text-align: center; }
        .title p { margin: 0; font-size: 12pt; text-align: center; }
        
        .content { font-size: 12pt; text-align: justify; margin-bottom: 15px; }
        .field-table { width: 100%; margin: 15px 0 15px 40px; border: none; }
        .field-table td { padding: 4px 0; vertical-align: top; }
        .field-table td:first-child { width: 220px; font-weight: ${surat.type.toLowerCase().includes("usaha") || surat.type.toLowerCase().includes("pindah") ? "normal" : "bold"}; }
        .field-table td:nth-child(2) { width: 20px; text-align: center; }
        
        .footer-table { width: 100%; margin-top: 30px; border: none; table-layout: fixed; }
        .footer-table td { width: 50%; text-align: center; vertical-align: top; }
        .sign-box { display: flex; flex-direction: column; justify-content: space-between; align-items: center; }
        .sign-box p { margin: 0; }
        .bold-under { font-weight: bold; text-decoration: underline; text-transform: uppercase; white-space: nowrap; }
      </style></head>
      <body>
        ${kopHeaderHtml}
        
        <div class="title">
          <h3>${escapeHtml(surat.type)}</h3>
          <p>${surat.type.toLowerCase().includes("usaha") || surat.type.toLowerCase().includes("pindah") ? "No :" : "Nomor :"} ${escapeHtml(surat.noSurat || ".........................../20")}</p>
        </div>
        
        <div class="content">
          <p>Yang bertanda tangan dibawah ini, pengurus ${escapeHtml(openingWilayah)}, menerangkan bahwa :</p>
          
          ${(() => {
            const t = surat.type.toLowerCase();
            const formEntries = Object.entries(surat.formData);
            const getLabel = (k: string) => ({
                noKtp: "No. KTP", ttl: "Tempat, Tanggal Lahir", jk: "Jenis Kelamin",
                nik: "No. KTP / NIK", pekerjaan: "Pekerjaan", agama: "Agama", alamat: "Alamat",
                kewarganegaraan: "Kewarganegaraan", keperluan: "Keperluan", namaUsaha: "Nama Usaha",
                jenisUsaha: "Jenis Usaha", alamatUsaha: "Alamat Tempat Usaha", lamaTinggal: "Lama Tinggal",
                alamatDomisili: "Alamat Domisili", alamatAsal: "Alamat Asal", pindahKe: "Pindah ke",
                alasanPindah: "Alasan Pindah", hariTanggal: "Hari / Tanggal", jam: "Jam"
              }[k] || k.charAt(0).toUpperCase() + k.slice(1));
              
            const renderTable = (entries: any[]) => `
              <table class="field-table">
                ${entries.map(([k, v]) => {
                  if (k === "nama" || k === "pemohon") return "";
                  return `<tr><td>${escapeHtml(getLabel(k))}</td><td>:</td><td>${escapeHtml(v)}</td></tr>`;
                }).join("")}
              </table>
            `;

            let mainContent = "";

            if (t.includes("kematian")) {
              mainContent = `
                <table class="field-table"><tr><td>Nama</td><td>:</td><td>${escapeHtml(surat.pemohon)}</td></tr></table>
              ` + renderTable(formEntries.slice(0, 5)) + `
                <p>Adalah benar warga kami dilingkungan ${escapeHtml(inlineWilayah)}, yang telah <b>meninggal dunia</b> pada :</p>
              ` + renderTable(formEntries.slice(5));
            } else if (t.includes("tidak mampu")) {
              mainContent = `
                <table class="field-table"><tr><td>Nama</td><td>:</td><td>${escapeHtml(surat.pemohon)}</td></tr></table>
              ` + renderTable(formEntries.slice(0, 6)) + `
                <p>Menerangkan bahwa nama tersebut adalah warga dari <b>keluarga yang tidak mampu</b>, Surat Keterangan Tidak Mampu ini dipergunakan untuk :</p>
                <div style="text-align: center; padding: 20px 0; border-bottom: 1px dotted #000; margin: 0 80px; font-weight: bold;">
                  ${escapeHtml(surat.formData.keperluan || "...........................................................................")}
                </div>
              `;
            } else if (t.includes("usaha")) {
              mainContent = `
                <table class="field-table"><tr><td>Nama</td><td>:</td><td>${escapeHtml(surat.pemohon)}</td></tr></table>
              ` + renderTable(formEntries.slice(0, 8)) + `
                <p>Menerangkan bahwa yang bersangkutan benar memiliki usaha sebagai berikut :</p>
              ` + `
                <table class="field-table">
                  ${formEntries.slice(8).map(([k, v]) => `<tr><td>${escapeHtml(k === 'alamatUsaha' ? 'Alamat' : getLabel(k))}</td><td>:</td><td>${escapeHtml(v)}</td></tr>`).join("")}
                </table>
              `;
            } else if (t.includes("pindah")) {
              mainContent = `
                <table class="field-table"><tr><td>Nama</td><td>:</td><td>${escapeHtml(surat.pemohon)}</td></tr></table>
              ` + renderTable(formEntries.slice(0, 8)) + `
                <div style="height: 20px;"></div>
                <table class="field-table">
                  ${formEntries.slice(8).map(([k, v]) => `<tr><td>${escapeHtml(getLabel(k))}</td><td>:</td><td>${escapeHtml(v)}</td></tr>`).join("")}
                </table>
              `;
            } else {
              mainContent = `
                <table class="field-table">
                  <tr><td>Nama</td><td>:</td><td>${escapeHtml(surat.pemohon)}</td></tr>
                  ${formEntries.map(([k, v]) => {
                    if (k === "nama" || k === "pemohon") return "";
                    return `<tr><td>${escapeHtml(getLabel(k))}</td><td>:</td><td>${escapeHtml(v)}</td></tr>`;
                  }).join("")}
                </table>
              `;
            }

            let footerDesc = "";
            if (t.includes("pengantar")) footerDesc = "<p>Demikian surat pengantar ini diberikan untuk dapat dipergunakan sebagaimana mestinya.</p>";
            else if (t.includes("domisili")) footerDesc = `
              <div style="margin-top: 20px; line-height: 1.4;">
                <p>Menerangkan bahwa yang bersangkutan benar berdomisili dilingkungan ${escapeHtml(inlineWilayah)}.</p>
                <p>Surat keterangan domisili ini berlaku selama 3 (tiga) bulan sejak surat ini diterbitkan.</p>
                <p>Demikian surat keterangan ini dibuat dengan sebenarnya.</p>
              </div>
            `;
            else if (t.includes("usaha")) footerDesc = "<p>Demikian surat keterangan usaha ini dibuat dengan sebenarnya, yang <b>bukan merupakan Surat Izin Usaha</b>, dan dapat dipergunakan sebagaimana mestinya.</p>";
            else if (t.includes("pindah")) footerDesc = "<p>Demikian surat keterangan pindah ini dibuat dengan sebenarnya, dan dapat dipergunakan sebagaimana mestinya.</p>";
            else if (t.includes("kematian") || t.includes("tidak mampu")) footerDesc = "<p>Demikian surat keterangan ini dibuat dengan sebenarnya.</p>";
            else footerDesc = "<p>Demikian agar segenap pihak yang berwenang di harap maklum, dan dapat memberikan bantuan sesuai dengan keperluannya.</p>";

            return mainContent + footerDesc;
          })()}
        </div>
        
        <div style="text-align: right; margin-bottom: 20px; margin-right: 40px;">
          ${surat.type.toLowerCase().includes("usaha") || surat.type.toLowerCase().includes("pindah") ? `${cityName ? `${escapeHtml(cityName)}, ` : ""}............................................ 20` : `${cityName ? `${escapeHtml(cityName)}, ` : ""}${escapeHtml(dateStr)}`}
        </div>
        
        ${(() => {
          const t = surat.type.toLowerCase();
          if (t.includes("kematian") || t.includes("tidak mampu") || t.includes("domisili") || t.includes("usaha") || t.includes("pindah")) {
            return `
              <table class="footer-table" style="width: 100%;">
                <tr>
                  <td style="width: 33.33%;">
                    <div class="sign-box">
                      <p>Pemohon,</p>
                      <div style="height: 50px;"></div>
                      <p class="bold-under" style="white-space: nowrap;">( ${escapeHtml(surat.pemohon)} )</p>
                    </div>
                  </td>
                  <td style="width: 33.33%;">
                    <div class="sign-box">
                      <p>Ketua ${escapeHtml(identity.rt_name)}</p>
                      <div style="height: 50px;"></div>
                      <p class="bold-under" style="white-space: nowrap;">( ........................... )</p>
                    </div>
                  </td>
                  <td style="width: 33.33%;">
                    <div class="sign-box">
                      <p>Ketua ${escapeHtml(identity.rw_name)}</p>
                      <div style="height: 50px;"></div>
                      <p class="bold-under" style="white-space: nowrap;">( ........................... )</p>
                    </div>
                  </td>
                </tr>
              </table>
            `;
          } else {
            return `
              <table class="footer-table" style="width: 100%;">
                <tr>
                  <td style="width: 50%;"></td>
                  <td style="width: 50%; text-align: right; padding-right: 40px;">
                    <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 50px;">
                      <p>Ketua ${escapeHtml(identity.rt_name)} / ${escapeHtml(identity.rw_name)}</p>
                      <p class="bold-under" style="white-space: nowrap;">( ........................... )</p>
                    </div>
                  </td>
                </tr>
              </table>
            `;
          }
        })()}
      </body></html>`;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      onClose();
      router.push("/dashboard/surat/dokumentasi");
      router.refresh();
    }, 500);
  };

  if (!mounted) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}
      onClick={onClose}
    >
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
        className={`glass-card w-full ${isAdmin && surat.status !== "Di Setujui" ? "max-w-7xl h-[90vh]" : "max-w-lg max-h-[90vh]"} p-0 overflow-hidden flex flex-col`} onClick={e => e.stopPropagation()}>
        
        {/* Header Toolbar */}
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <FileText className="w-4 h-4 text-blue-400" />
            </div>
            <h3 className="font-bold">{surat.type}</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Column 1: Info/Input */}
          <div className={`${isAdmin && surat.status !== "Di Setujui" ? "md:w-1/3" : "w-full"} min-h-0 p-6 overflow-y-auto bg-white/5 border-r border-white/10`}>
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-bold uppercase text-white/40 mb-3 tracking-widest">Detail Pengajuan</h4>
                <div className="space-y-2.5 bg-white/5 p-4 rounded-xl border border-white/10">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/40">Pemohon</span>
                    <span className="font-medium">{surat.pemohon}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-white/40">Waktu</span>
                    <span className="font-medium">{surat.tanggal} {surat.waktu}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-white/40">Status</span>
                    <div className={`font-bold ${
                    surat.status === "Di Setujui" ? "text-green-400" : 
                    surat.status === "Ditolak" ? "text-rose-400" : 
                    "text-yellow-400"
                  }`}>
                    {surat.status}
                  </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase text-white/40 mb-3 tracking-widest">Data Form</h4>
                <div className="space-y-3">
                  {surat.formData && Object.entries(surat.formData).map(([k, v]) => (
                    <div key={k} className="group">
                      <label className="block text-[10px] font-bold uppercase text-white/30 mb-1 group-hover:text-blue-400/50 transition-colors">
                        {{
                          noKtp: "No. KTP",
                          ttl: "Tempat/Tgl Lahir",
                          jk: "Jenis Kelamin",
                          nik: "NIK",
                          pekerjaan: "Pekerjaan",
                          agama: "Agama",
                          alamat: "Alamat",
                          keperluan: "Dipergunakan Untuk",
                          namaUsaha: "Nama Usaha",
                          jenisUsaha: "Jenis Usaha",
                          alamatUsaha: "Alamat Usaha",
                          lamaTinggal: "Lama Tinggal",
                          alamatDomisili: "Alamat Domisili",
                          alamatAsal: "Alamat Asal",
                          alamatTujuan: "Alamat Tujuan",
                          alasanPindah: "Alasan Pindah",
                          hariTanggal: "Hari / Tanggal",
                          jam: "Jam"
                        }[k] || k}
                      </label>
                      <div className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/5 text-sm">{String(v)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Actions */}
              {isAdmin && surat.status !== "Di Setujui" && (
                <div className="pt-6 border-t border-white/10 space-y-4">
                  <div>
                    <label className="block text-sm font-bold mb-2 text-white/80">Nomor Surat</label>
                    <input type="text" className="glass-input w-full px-5 py-4 rounded-2xl text-base border-blue-500/30 focus:border-blue-500 ring-blue-500/20"
                      placeholder={`Contoh: 001/${identity.rt_name.replace(/\s+/g, ".")}/2026`}
                      value={noSurat}
                      onChange={e => setNoSurat(e.target.value)} />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={handleApprove} disabled={loading || !noSurat.trim()}
                      className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-3 disabled:opacity-50">
                      <CheckCircle size={18} /> {loading ? "..." : "Setujui"}
                    </button>
                    <button onClick={handleReject} disabled={loading}
                      className="px-6 py-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold hover:bg-rose-500/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50">
                      <X size={18} /> Tolak
                    </button>
                  </div>
                </div>
              )}

              {surat.status === "Di Setujui" && (
                <div className="space-y-2">
                  <button onClick={handlePrint}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-3">
                    <Printer size={18} /> Cetak Surat Resmi
                  </button>
                  <a
                    href={generateWhatsAppLink(
                      surat.formData?.noHp || surat.formData?.hp || surat.formData?.telepon || "",
                      formatSuratNotification({
                        type: surat.type,
                        pemohon: surat.pemohon,
                        status: surat.status,
                        noSurat: noSurat || surat.noSurat,
                        rtName: identity.rt_name,
                        rwName: identity.rw_name,
                        wilayahName: identity.wilayah_name,
                        appTitle: identity.app_title,
                      })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 rounded-2xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 font-bold transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <Send size={16} /> Kirim Update via WhatsApp
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Live Preview (Only for Admin Approval Mode) */}
          {isAdmin && surat.status !== "Di Setujui" && (
            <div className="flex-1 bg-gray-200 overflow-y-auto p-8 flex justify-center">
              <div className={`w-full max-w-[800px] h-fit bg-white text-black shadow-2xl p-12 scale-[0.85] origin-top ${surat.type.toLowerCase().includes("usaha") ? "font-sans" : "font-serif"}`}>
                {/* Header */}
                <div className={`flex items-center gap-4 border-b-2 ${surat.type.toLowerCase().includes("kematian") || surat.type.toLowerCase().includes("tidak mampu") || surat.type.toLowerCase().includes("domisili") || surat.type.toLowerCase().includes("usaha") ? "border-blue-400" : "border-black"} pb-4 mb-6`}>
                  {identity.kop_logo_url && (
                    <img
                      src={identity.kop_logo_url}
                      className="h-[75px] w-[75px] object-contain shrink-0"
                      alt="Logo Kop Surat"
                    />
                  )}
                  <div className="flex-1 text-center font-bold text-[14pt] leading-tight uppercase">
                    {surat.type.toLowerCase().includes("kematian") || surat.type.toLowerCase().includes("tidak mampu") || surat.type.toLowerCase().includes("domisili") || surat.type.toLowerCase().includes("usaha") ? (
                      <>
                        {formatKopPemerintah(identity.kota_kabupaten) && (
                          <p>{formatKopPemerintah(identity.kota_kabupaten)}</p>
                        )}
                        <p>{identity.rt_name} {identity.rw_name}</p>
                        {formatKopWilayah(identity.wilayah_name, identity.kecamatan) && (
                          <p>{formatKopWilayah(identity.wilayah_name, identity.kecamatan)}</p>
                        )}
                        {identity.kodepos.trim() && <p>{identity.kodepos.trim()}</p>}
                      </>
                    ) : (
                      <>
                        <p>{identity.rt_name} / {identity.rw_name}</p>
                        {identity.wilayah_name.trim() && (
                          <p>
                            {/^(kelurahan|kel\.|desa)\b/i.test(identity.wilayah_name.trim())
                              ? identity.wilayah_name
                              : `KELURAHAN ${identity.wilayah_name}`}
                          </p>
                        )}
                        {formatKopKecamatanKota(identity.kecamatan, identity.kota_kabupaten, identity.kodepos) && (
                          <p>{formatKopKecamatanKota(identity.kecamatan, identity.kota_kabupaten, identity.kodepos)}</p>
                        )}
                      </>
                    )}
                  </div>
                  {identity.kop_logo_url && <div className="w-[75px] shrink-0" />}
                </div>

                <div className="text-center mb-8">
                  <h3 className="text-[14pt] font-bold underline uppercase">{surat.type}</h3>
                  <p className="mt-1 font-sans text-base">{surat.type.toLowerCase().includes("usaha") ? "No :" : "Nomor :"} {noSurat || ".........................../20"}</p>
                </div>

                <div className="space-y-6 text-base leading-relaxed text-justify">
                  <p>{surat.type.toLowerCase().includes("kematian") || surat.type.toLowerCase().includes("tidak mampu") || surat.type.toLowerCase().includes("domisili") || surat.type.toLowerCase().includes("usaha")
                    ? `Yang bertanda tangan dibawah ini, pengurus ${formatSuratWilayahPhrase(identity)}, menerangkan bahwa :`
                    : `Yang bertanda tangan di bawah ini pengurus ${formatSuratWilayahPhrase(identity, { separator: " / ", includeKota: true })}, dengan ini menerangkan bahwa:`
                  }</p>
                  
                  {surat.type.toLowerCase().includes("kematian") ? (
                    <div className="space-y-4">
                      <table className="w-full my-4 ml-10">
                        <tbody>
                          <tr><td className="w-44 font-bold py-1">Nama</td><td className="w-5 text-center">:</td><td className="font-bold underline">{surat.pemohon}</td></tr>
                          {Object.entries(surat.formData).slice(0, 5).map(([k, v]) => {
                            if (k === "nama" || k === "pemohon") return null;
                            const label = {
                              noKtp: "No. KTP",
                              ttl: "Tempat, Tanggal Lahir",
                              jk: "Jenis Kelamin",
                              nik: "NIK",
                              agama: "Agama",
                              alamat: "Alamat"
                            }[k] || k;
                            return (
                              <tr key={k}>
                                <td className="font-bold py-1">{label}</td>
                                <td className="text-center">:</td>
                                <td className="border-b border-dotted border-gray-400">{String(v)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <p>Adalah benar warga kami dilingkungan {formatSuratWilayahPhrase(identity, { kelurahanPrefix: false })}, yang telah <b className="italic">meninggal dunia</b> pada :</p>
                      <table className="w-full my-4 ml-10">
                        <tbody>
                          {Object.entries(surat.formData).slice(5).map(([k, v]) => {
                            const label = { hariTanggal: "Hari / Tanggal", jam: "Jam" }[k] || k;
                            return (
                              <tr key={k}>
                                <td className="w-44 font-bold py-1">{label}</td>
                                <td className="w-5 text-center">:</td>
                                <td className="border-b border-dotted border-gray-400">{String(v)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : surat.type.toLowerCase().includes("tidak mampu") ? (
                    <div className="space-y-4">
                      <table className="w-full my-4 ml-10">
                        <tbody>
                          <tr><td className="w-44 font-bold py-1">Nama</td><td className="w-5 text-center">:</td><td className="font-bold underline">{surat.pemohon}</td></tr>
                          {Object.entries(surat.formData).slice(0, 6).map(([k, v]) => {
                            if (k === "nama" || k === "pemohon") return null;
                            const label = {
                              noKtp: "No. KTP",
                              ttl: "Tempat, Tanggal Lahir",
                              jk: "Jenis Kelamin",
                              nik: "NIK",
                              agama: "Agama",
                              pekerjaan: "Pekerjaan",
                              alamat: "Alamat"
                            }[k] || k;
                            return (
                              <tr key={k}>
                                <td className="font-bold py-1">{label}</td>
                                <td className="text-center">:</td>
                                <td className="border-b border-dotted border-gray-400">{String(v)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <p>Menerangkan bahwa nama tersebut adalah warga dari <b className="italic">keluarga yang tidak mampu</b>, Surat Keterangan Tidak Mampu ini dipergunakan untuk :</p>
                      <div className="text-center py-4 border-b border-dotted border-gray-400 mx-20 font-bold italic text-lg">
                        {surat.formData.keperluan || "..........................................................................."}
                      </div>
                    </div>
                  ) : surat.type.toLowerCase().includes("usaha") ? (
                    <div className="space-y-4">
                      <table className="w-full my-4 ml-10">
                        <tbody>
                          <tr><td className="w-56 py-1">Nama</td><td className="w-5 text-center">:</td><td className="">{surat.pemohon}</td></tr>
                          {Object.entries(surat.formData).slice(0, 8).map(([k, v]) => {
                            if (k === "nama" || k === "pemohon") return null;
                            const label = {
                              noKtp: "No. KTP",
                              ttl: "Tempat, Tanggal Lahir",
                              jk: "Jenis Kelamin",
                              nik: "No. KTP / NIK",
                              kewarganegaraan: "Kewarganegaraan",
                              agama: "Agama",
                              pekerjaan: "Pekerjaan",
                              alamat: "Alamat"
                            }[k] || k;
                            return (
                              <tr key={k}>
                                <td className="py-1">{label}</td>
                                <td className="text-center">:</td>
                                <td className="">{String(v)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <p>Menerangkan bahwa yang bersangkutan benar memiliki usaha sebagai berikut :</p>
                      <table className="w-full my-4 ml-10">
                        <tbody>
                          {Object.entries(surat.formData).slice(8).map(([k, v]) => {
                            const label = k === 'alamatUsaha' ? 'Alamat' : k === 'jenisUsaha' ? 'Jenis Usaha' : k;
                            return (
                              <tr key={k}>
                                <td className="w-56 py-1">{label}</td>
                                <td className="w-5 text-center">:</td>
                                <td className="">{String(v)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <table className="w-full my-6 ml-10">
                      <tbody>
                        <tr><td className="w-44 font-bold py-1">Nama Lengkap</td><td className="w-5 text-center">:</td><td className="font-bold underline">{surat.pemohon}</td></tr>
                        {surat.formData && Object.entries(surat.formData).map(([k, v]) => {
                          if (k === "nama" || k === "pemohon") return null;
                          const label = {
                            noKtp: "No. KTP",
                            ttl: "Tempat/Tgl Lahir",
                            jk: "Jenis Kelamin",
                            nik: "NIK",
                            namaUsaha: "Nama Usaha",
                            jenisUsaha: "Jenis Usaha",
                            alamatUsaha: "Alamat Usaha",
                            lamaTinggal: "Lama Tinggal",
                            alamatDomisili: "Alamat Domisili",
                            alamatAsal: "Alamat Asal",
                            alamatTujuan: "Alamat Tujuan",
                            alasanPindah: "Alasan Pindah",
                            hariTanggal: "Hari / Tanggal",
                            jam: "Jam"
                          }[k] || k.charAt(0).toUpperCase() + k.slice(1);
                          return (
                            <tr key={k}>
                              <td className="font-bold py-1">{label}</td>
                              <td className="text-center">:</td>
                              <td className="border-b border-dotted border-gray-400">{String(v)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                  
                  
                  {(() => {
                    const t = surat.type.toLowerCase();
                    if (t.includes("pengantar")) return <p>Demikian surat pengantar ini diberikan untuk dapat dipergunakan sebagaimana mestinya.</p>;
                    if (t.includes("domisili")) return (
                      <div className="mt-8 space-y-2">
                        <p>Menerangkan bahwa yang bersangkutan benar berdomisili dilingkungan {formatSuratWilayahPhrase(identity, { kelurahanPrefix: false })}.</p>
                        <p>Surat keterangan domisili ini berlaku selama 3 (tiga) bulan sejak surat ini diterbitkan.</p>
                        <p>Demikian surat keterangan ini dibuat dengan sebenarnya.</p>
                      </div>
                    );
                    if (t.includes("usaha")) return <p>Demikian surat keterangan usaha ini dibuat dengan sebenarnya, yang <b className="font-bold">bukan merupakan Surat Izin Usaha</b>, dan dapat dipergunakan sebagaimana mestinya.</p>;
                    if (t.includes("pindah")) return <p>Demikian surat keterangan pindah ini diberikan untuk dapat dipergunakan di tempat tujuan baru.</p>;
                    if (t.includes("kematian") || t.includes("tidak mampu")) return <p>Demikian surat keterangan ini dibuat dengan sebenarnya.</p>;
                    return <p>Demikian agar segenap pihak yang berwenang di harap maklum, and dapat memberikan bantuan sesuai dengan keperluannya.</p>;
                  })()}
                </div>

                 {surat.type.toLowerCase().includes("kematian") || surat.type.toLowerCase().includes("tidak mampu") || surat.type.toLowerCase().includes("domisili") || surat.type.toLowerCase().includes("usaha") ? (
                  <div className="mt-12">
                    <p className="text-right mr-10 mb-10">
                      {formatSuratCityName(identity.kota_kabupaten) ? `${formatSuratCityName(identity.kota_kabupaten)}, ` : ""}............................................ 20
                    </p>
                    <div className="grid grid-cols-3 text-center text-base">
                      <div className="flex flex-col items-center">
                        <p>Pemohon,</p>
                        <div className="h-24"></div>
                        <p className="font-bold uppercase">( {surat.pemohon} )</p>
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
                  </div>
                ) : (
                  <div className="flex flex-col items-end mt-12 mr-10 space-y-20">
                    <div className="text-center">
                      <p>{formatSuratCityName(identity.kota_kabupaten) ? `${formatSuratCityName(identity.kota_kabupaten)}, ` : ""}{mounted ? new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : "..."}</p>
                      <p>Ketua {identity.rt_name} / {identity.rw_name}</p>
                    </div>
                    <p className="font-bold underline uppercase">( ............................. )</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
