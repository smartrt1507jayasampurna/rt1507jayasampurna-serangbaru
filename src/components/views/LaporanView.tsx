"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquareWarning, Plus, X, CheckCircle, Clock, AlertCircle,
  Bold, Italic, Underline, List, ListOrdered, AlignLeft, AlignCenter,
  AlignRight, Upload, ImageIcon, Video, Trash2, Eye, FileText, Download, ChevronLeft, ChevronRight
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

interface Laporan {
  id: string;
  tanggal: string;
  pelapor: string;
  kategori: string;
  deskripsi: string;
  isiLaporan: string;
  buktiUrl: string;
  status: string;
  createdAt: string;
}

const emptyForm = { pelapor: "", kategori: "", deskripsi: "" };
const kategoriList = ["Keamanan", "Kebersihan", "Infrastruktur", "Sosial", "Lainnya"];

const statusConfig: Record<string, { color: string; icon: React.ElementType; label: string }> = {
  "Baru": { color: "bg-blue-500/20 text-blue-300 border border-blue-500/30", icon: AlertCircle, label: "Baru" },
  "Diproses": { color: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30", icon: Clock, label: "Diproses" },
  "Selesai": { color: "bg-green-500/20 text-green-300 border border-green-500/30", icon: CheckCircle, label: "Selesai" },
};

const exec = (command: string, value: string = "") => {
  if (typeof document !== "undefined") {
    document.execCommand(command, false, value);
  }
};

const toolbarBtns = [
  { icon: Bold, cmd: "bold", title: "Bold" },
  { icon: Italic, cmd: "italic", title: "Italic" },
  { icon: Underline, cmd: "underline", title: "Underline" },
  { icon: List, cmd: "insertUnorderedList", title: "Bullet List" },
  { icon: ListOrdered, cmd: "insertOrderedList", title: "Numbered List" },
  { icon: AlignLeft, cmd: "justifyLeft", title: "Align Left" },
  { icon: AlignCenter, cmd: "justifyCenter", title: "Align Center" },
  { icon: AlignRight, cmd: "justifyRight", title: "Align Right" },
];

function RichTextEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = value;
    }
  }, []); // Only sync on mount to avoid cursor jumps

  const handleInput = () => {
    const html = editorRef.current?.innerHTML || "";
    onChange(html);
  };

  return (
    <div className="rounded-xl overflow-hidden border border-white/10">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-white/5 border-b border-white/10">
        <select
          onChange={(e) => exec("formatBlock", e.target.value)}
          className="text-xs bg-white/10 text-white rounded-lg px-2 py-1 border border-white/10 mr-1"
        >
          <option value="p" className="bg-slate-800">Normal</option>
          <option value="h2" className="bg-slate-800">Heading 2</option>
          <option value="h3" className="bg-slate-800">Heading 3</option>
        </select>
        {toolbarBtns.map(({ icon: Icon, cmd, title }) => (
          <button
            key={cmd}
            type="button"
            title={title}
            onMouseDown={(e) => { e.preventDefault(); exec(cmd); }}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white/70 hover:text-white transition-colors"
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>
      {/* Editable area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        className="min-h-[180px] px-4 py-3 text-sm text-white/90 outline-none bg-white/5 leading-relaxed text-left"
        style={{ wordBreak: "break-word" }}
        dir="ltr"
        data-placeholder="Tulis laporan Anda di sini..."
      />
      <style>{`
        [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: #94a3b8;
          pointer-events: none;
        }
        [contenteditable] { text-align: left !important; direction: ltr !important; }
        [contenteditable] h2 { font-size: 1.25rem; font-weight: 700; margin: 0.5rem 0; text-align: left !important; direction: ltr !important; }
        [contenteditable] h3 { font-size: 1.1rem; font-weight: 600; margin: 0.4rem 0; text-align: left !important; direction: ltr !important; }
        [contenteditable] ul { list-style: disc; padding-left: 1.5rem; margin: 0.25rem 0; text-align: left !important; direction: ltr !important; }
        [contenteditable] ol { list-style: decimal; padding-left: 1.5rem; margin: 0.25rem 0; text-align: left !important; direction: ltr !important; }
      `}</style>
    </div>
  );
}

function MediaPreview({ url, onRemove }: { url: string; onRemove: () => void }) {
  const isVideo = url.startsWith("data:video/") || url.match(/\.(mp4|webm|ogg|mov)$/i);
  return (
    <div className="relative group rounded-xl overflow-hidden border border-white/10 bg-black/30">
      {isVideo ? (
        <video src={url} className="w-full h-28 object-cover" controls={false} />
      ) : (
        <img src={url} alt="bukti" className="w-full h-28 object-cover" />
      )}
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <button onClick={onRemove} className="p-1.5 rounded-full bg-red-500/80 hover:bg-red-500 text-white">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <div className="absolute top-1.5 left-1.5 p-1 rounded-md bg-black/60">
        {isVideo ? <Video className="w-3 h-3 text-white" /> : <ImageIcon className="w-3 h-3 text-white" />}
      </div>
    </div>
  );
}

function PreviewModal({ laporan, onClose }: { laporan: Laporan; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  useEffect(() => { setMounted(true); }, []);
  
  const files: string[] = (() => { try { return JSON.parse(laporan.buktiUrl || "[]"); } catch { return []; } })();
  const imageFiles = files.filter((url) => !(url.startsWith("data:video/") || url.match(/\.(mp4|webm|ogg|mov)$/i)));
  const currentImgIdx = lightboxUrl ? imageFiles.indexOf(lightboxUrl) : -1;
  const cfg = statusConfig[laporan.status] || statusConfig["Baru"];
  const Icon = cfg.icon;
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
        className="glass-card w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-slate-200 pb-4 mb-6" dir="ltr">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="w-9" />
            <h2 className="text-center text-xl sm:text-2xl font-black tracking-widest uppercase text-slate-900">LAPORAN RESMI WARGA</h2>
            <button
              onClick={onClose}
              aria-label="Tutup detail laporan"
              className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-[120px_10px_1fr] gap-y-2 text-sm text-slate-700 text-left">
            <span className="font-bold text-slate-500 uppercase tracking-tighter">PELAPOR</span>
            <span>:</span>
            <span className="font-bold text-slate-900 uppercase">{laporan.pelapor}</span>

            <span className="font-bold text-slate-500 uppercase tracking-tighter">KATEGORI</span>
            <span>:</span>
            <span className="px-2.5 py-0.5 rounded bg-slate-100 border border-slate-200 w-fit text-xs font-bold text-slate-800">{laporan.kategori}</span>

            <span className="font-bold text-slate-500 uppercase tracking-tighter">TANGGAL</span>
            <span>:</span>
            <span className="text-slate-700">{mounted ? new Date(laporan.tanggal).toLocaleString("id-ID", { dateStyle: 'long', timeStyle: 'short' }) : "..."}</span>

            <span className="font-bold text-slate-500 uppercase tracking-tighter">STATUS</span>
            <span>:</span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full w-fit text-[10px] font-black uppercase tracking-widest ${cfg.color}`}>
              <Icon className="w-3 h-3" />{laporan.status}
            </span>
          </div>
        </div>

        <div className="mb-8" dir="ltr">
          <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">Isi Laporan Detail</h4>
          {laporan.isiLaporan ? (
            <div
              className="min-h-[160px] text-slate-800 leading-relaxed text-sm bg-slate-50 p-5 rounded-2xl border border-slate-200 text-left whitespace-pre-wrap report-content-ltr"
              dangerouslySetInnerHTML={{ __html: laporan.isiLaporan }}
              style={{ textAlign: 'left', direction: 'ltr' }}
            />
          ) : (
            <div className="min-h-[160px] text-slate-800 leading-relaxed text-sm bg-slate-50 p-5 rounded-2xl border border-slate-200 text-left whitespace-pre-wrap report-content-ltr" style={{ textAlign: 'left', direction: 'ltr' }}>
              {laporan.deskripsi}
            </div>
          )}
        </div>
        <style>{`
          .report-content-ltr * {
            text-align: left !important;
            direction: ltr !important;
          }
        `}</style>
        {files.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-slate-700 mb-2">
              Bukti Laporan ({files.length} file) <span className="text-xs font-normal text-slate-500">— klik gambar untuk memperbesar</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {files.map((url, i) => {
                const isVideo = url.startsWith("data:video/") || url.match(/\.(mp4|webm|ogg|mov)$/i);
                return isVideo ? (
                  <video key={i} src={url} controls className="w-full rounded-xl border border-slate-200 bg-black" />
                ) : (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setLightboxUrl(url)}
                    className="group relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-square cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
                  >
                    <img src={url} alt={`bukti-${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>

      {/* In-app Lightbox Modal (mendukung data URL base64 & URL biasa tanpa terblokir browser) */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxUrl(null);
            }}
          >
            <div
              className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between text-white px-1">
                <span className="text-xs sm:text-sm font-semibold text-white/80">
                  Bukti Laporan {imageFiles.length > 1 && currentImgIdx >= 0 ? `(${currentImgIdx + 1} / ${imageFiles.length})` : ""}
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={lightboxUrl}
                    download={`bukti-laporan-${currentImgIdx >= 0 ? currentImgIdx + 1 : 1}.jpg`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh
                  </a>
                  <button
                    type="button"
                    onClick={() => setLightboxUrl(null)}
                    aria-label="Tutup gambar"
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="relative w-full flex items-center justify-center">
                {imageFiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx = (currentImgIdx - 1 + imageFiles.length) % imageFiles.length;
                      setLightboxUrl(imageFiles[prevIdx]);
                    }}
                    aria-label="Gambar sebelumnya"
                    className="absolute left-2 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                <img
                  src={lightboxUrl}
                  alt="Preview Bukti Laporan"
                  className="max-w-full max-h-[78vh] object-contain rounded-2xl shadow-2xl bg-black/40"
                />

                {imageFiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (currentImgIdx + 1) % imageFiles.length;
                      setLightboxUrl(imageFiles[nextIdx]);
                    }}
                    aria-label="Gambar berikutnya"
                    className="absolute right-2 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function LaporanView({ initialLaporan, userRole }: { initialLaporan: Laporan[]; userRole: string }) {
  const [list, setList] = useState<Laporan[]>(initialLaporan);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [isiLaporan, setIsiLaporan] = useState("");
  const [mediaFiles, setMediaFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [previewItem, setPreviewItem] = useState<Laporan | null>(null);
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setMounted(true); }, []);
  const isAdmin = userRole === "admin";

  // Real-time polling
  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await fetch("/api/laporan");
        if (res.ok) setList(await res.json());
      } catch {}
    };
    const iv = setInterval(fetch_, 8000);
    return () => clearInterval(iv);
  }, []);

  const handleUpload = useCallback(async (files: FileList) => {
    setUploading(true);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) { const data = await res.json(); urls.push(data.url); }
    }
    setMediaFiles(prev => [...prev, ...urls]);
    setUploading(false);
  }, []);

  const handleSave = async () => {
    if (!form.pelapor || !form.kategori) return;
    setLoading(true);
    const plain = (new DOMParser().parseFromString(isiLaporan, "text/html").body.textContent || "").slice(0, 200);
    const res = await fetch("/api/laporan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, deskripsi: plain, isiLaporan, buktiUrl: mediaFiles }),
    });
    if (res.ok) {
      const created = await res.json();
      setList(prev => [created, ...prev]);
    }
    setShowForm(false);
    setLoading(false);
    setForm(emptyForm);
    setIsiLaporan("");
    setMediaFiles([]);
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/laporan/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setList(prev => prev.map(l => l.id === id ? { ...l, status } : l));
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus laporan warga ini?")) return;
    const res = await fetch(`/api/laporan/${id}`, { method: "DELETE" });
    if (res.ok) {
      setList(prev => prev.filter(l => l.id !== id));
    } else {
      alert("Gagal menghapus laporan");
    }
  };

  if (!mounted) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/20"></div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <MessageSquareWarning className="w-6 h-6 text-orange-400" /> Laporan Warga
        </h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-lg hover:scale-105 transition-transform"
            style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}
          >
            <Plus className="w-4 h-4" /> Buat Laporan
          </button>
        )}
      </div>

      {/* Form Buat Laporan */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.98 }}
          >
            <GlassCard>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-orange-400" /> Formulir Laporan
                </h3>
                <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5 text-white/60 uppercase tracking-wider">Nama Pelapor *</label>
                  <input
                    className="glass-input w-full px-4 py-2.5 rounded-xl text-sm"
                    placeholder="Masukkan nama lengkap..."
                    value={form.pelapor}
                    onChange={e => setForm({ ...form, pelapor: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5 text-white/60 uppercase tracking-wider">Kategori *</label>
                  <select
                    className="glass-input w-full px-4 py-2.5 rounded-xl text-sm"
                    value={form.kategori}
                    onChange={e => setForm({ ...form, kategori: e.target.value })}
                  >
                    <option value="">Pilih Kategori</option>
                    {kategoriList.map(k => <option key={k} value={k} className="bg-slate-800">{k}</option>)}
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-xs font-medium mb-1.5 text-white/60 uppercase tracking-wider">Isi Laporan *</label>
                <RichTextEditor value={isiLaporan} onChange={setIsiLaporan} />
              </div>

              {/* Upload Bukti */}
              <div className="mb-5">
                <label className="block text-xs font-medium mb-2 text-white/60 uppercase tracking-wider">Upload Bukti (Foto / Video)</label>
                <div
                  className="border-2 border-dashed border-white/20 rounded-xl p-6 text-center hover:border-orange-400/50 hover:bg-orange-500/5 transition-all cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => { e.preventDefault(); if (e.dataTransfer.files.length) handleUpload(e.dataTransfer.files); }}
                >
                  <Upload className="w-8 h-8 text-white/30 mx-auto mb-2" />
                  <p className="text-sm text-white/50">Klik atau drag & drop foto/video</p>
                  <p className="text-xs text-white/30 mt-1">JPG, PNG, MP4, MOV — maks 50MB per file</p>
                  {uploading && <p className="text-xs text-orange-400 mt-2 animate-pulse">Mengupload...</p>}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={e => { if (e.target.files) handleUpload(e.target.files); }}
                />
                {mediaFiles.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    {mediaFiles.map((url, i) => (
                      <MediaPreview key={i} url={url} onRemove={() => setMediaFiles(prev => prev.filter((_, j) => j !== i))} />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm transition-colors">
                  Batal
                </button>
                <button
                  onClick={handleSave}
                  disabled={loading || !form.pelapor || !form.kategori || !isiLaporan || mediaFiles.length === 0}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 hover:scale-[1.01] transition-transform"
                  style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}
                >
                  {loading ? "Mengirim..." : "Kirim Laporan"}
                </button>
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabel Laporan */}
      <GlassCard className="overflow-hidden p-0">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-semibold text-base flex items-center gap-2">
            <MessageSquareWarning className="w-4 h-4 text-orange-400" /> Data Laporan
          </h3>
          <span className="text-xs text-white/40 bg-white/5 px-2.5 py-1 rounded-full">{list.length} laporan</span>
        </div>

        {list.length === 0 ? (
          <div className="py-16 text-center">
            <MessageSquareWarning className="w-12 h-12 text-white/10 mx-auto mb-3" />
            <p className="text-white/40 text-sm">Belum ada laporan masuk.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">No</th>
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">Nama Pelapor</th>
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">Kategori</th>
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">Isi Laporan</th>
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">Waktu</th>
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">Bukti</th>
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-xs text-white/40 uppercase tracking-wider font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {list.map((l, idx) => {
                  const files: string[] = (() => { try { return JSON.parse(l.buktiUrl || "[]"); } catch { return []; } })();
                  const cfg = statusConfig[l.status] || statusConfig["Baru"];
                  const Icon = cfg.icon;
                  return (
                    <motion.tr
                      key={l.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.04 }}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    >
                      <td className="px-4 py-3 text-white/40 font-mono text-xs">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{l.pelapor}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-md bg-white/10 text-white/70 text-xs">{l.kategori}</span>
                      </td>
                      <td className="px-4 py-3 max-w-xs text-left" dir="ltr">
                        <p className="text-white/70 text-xs line-clamp-2 leading-relaxed text-left" dir="ltr">{l.deskripsi || "—"}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-white/60 text-xs">
                          {mounted ? (() => {
                            const d = new Date(l.tanggal);
                            return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
                          })() : "..."}
                        </p>
                        <p className="text-white/30 text-xs">
                          {mounted ? (() => {
                            const d = new Date(l.tanggal);
                            return isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
                          })() : "..."}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {files.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(l)}
                            title="Klik untuk lihat bukti laporan"
                            className="flex items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity"
                          >
                            <div className="flex -space-x-2">
                              {files.slice(0, 3).map((url, i) => {
                                const isVid = url.startsWith("data:video/") || url.match(/\.(mp4|webm|ogg|mov)$/i);
                                return (
                                  <div key={i} className="w-8 h-8 rounded-lg overflow-hidden border-2 border-slate-200 bg-slate-100 flex items-center justify-center">
                                    {isVid ? <Video className="w-3 h-3 text-slate-600" /> : <img src={url} alt={`bukti-${i + 1}`} className="w-full h-full object-cover" />}
                                  </div>
                                );
                              })}
                            </div>
                            {files.length > 3 && <span className="text-xs text-slate-500">+{files.length - 3}</span>}
                          </button>
                        ) : (
                          <span className="text-white/25 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
                          <Icon className="w-3 h-3" />{l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setPreviewItem(l)}
                            className="p-1.5 rounded-lg bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 transition-colors"
                            title="Lihat Detail"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <>
                              {l.status !== "Selesai" && (
                                <>
                                  {l.status === "Baru" && (
                                    <button onClick={() => updateStatus(l.id, "Diproses")} className="px-2 py-1 rounded-lg text-xs bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30 transition-colors whitespace-nowrap">
                                      Proses
                                    </button>
                                  )}
                                  <button onClick={() => updateStatus(l.id, "Selesai")} className="px-2 py-1 rounded-lg text-xs bg-green-500/20 text-green-300 hover:bg-green-500/30 transition-colors whitespace-nowrap">
                                    Selesai
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => handleDelete(l.id)}
                                className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 transition-colors"
                                title="Hapus Laporan"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewItem && <PreviewModal laporan={previewItem} onClose={() => setPreviewItem(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}
