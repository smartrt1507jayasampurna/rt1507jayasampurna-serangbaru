"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, X, Users, UserCheck, Vote, BarChart3, History, CheckCircle, ImageIcon, Upload } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import { useIdentity } from "@/lib/useIdentity";

interface Candidate { id: string; noUrut: number; nama: string; visi: string; misi: string; fotoUrl?: string; votes: number; }
interface Voter { id: string; nama: string; nik: string; hasVoted: boolean; }
interface VotingLog { id: string; timestamp: string; message: string; }

const tabs = [
  { id: "paslon", label: "Data Paslon", icon: Users },
  { id: "pemilih", label: "Data Pemilih", icon: UserCheck },
  { id: "vote", label: "Bilik Suara", icon: Vote },
  { id: "hasil", label: "Hasil Voting", icon: BarChart3 },
  { id: "laporan", label: "Laporan", icon: History },
];

export default function VotingView() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string })?.role === "admin";
  const identity = useIdentity();

  const [activeTab, setActiveTab] = useState("paslon");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [voters, setVoters] = useState<Voter[]>([]);
  const [logs, setLogs] = useState<VotingLog[]>([]);

  // Candidate modal
  const [showCandModal, setShowCandModal] = useState(false);
  const [editCand, setEditCand] = useState<Candidate | null>(null);
  const [candForm, setCandForm] = useState({ noUrut: "", nama: "", visi: "", misi: "", fotoUrl: "" });
  const [deleteCandConfirm, setDeleteCandConfirm] = useState<string | null>(null);

  // Voter modal
  const [showVoterModal, setShowVoterModal] = useState(false);
  const [editVoter, setEditVoter] = useState<Voter | null>(null);
  const [voterForm, setVoterForm] = useState({ nama: "", nik: "" });
  const [deleteVoterConfirm, setDeleteVoterConfirm] = useState<string | null>(null);

  // Vote booth
  const [searchNik, setSearchNik] = useState("");
  const [hasSearchedNik, setHasSearchedNik] = useState(false);
  const [voterSearch, setVoterSearch] = useState("");
  const [foundVoter, setFoundVoter] = useState<Voter | null>(null);
  const [confirmVote, setConfirmVote] = useState<string | null>(null);
  const [showVoteSuccess, setShowVoteSuccess] = useState(false);
  const [electionDate, setElectionDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  
  const candFileRef = useRef<HTMLInputElement>(null);
  const [candPhotoFile, setCandPhotoFile] = useState<File | null>(null);
  const [candPhotoPreview, setCandPhotoPreview] = useState<string | null>(null);

  const refresh = async () => {
    try {
      const [c, v, l, cfg] = await Promise.all([
        fetch("/api/voting/candidates").then(r => r.json()),
        fetch("/api/voting/voters").then(r => r.json()),
        fetch("/api/voting/logs").then(r => r.json()),
        fetch("/api/voting/config").then(r => r.json()).catch(() => ({})),
      ]);
      
      if (cfg && cfg.electionDate) setElectionDate(cfg.electionDate);
      
      if (Array.isArray(c)) setCandidates(c);
      else console.error("Candidates is not an array:", c);
      
      if (Array.isArray(v)) setVoters(v);
      else console.error("Voters is not an array:", v);
      
      if (Array.isArray(l)) setLogs(l);
      else console.error("Logs is not an array:", l);
    } catch (err) {
      console.error("Failed to refresh voting data:", err);
    }
  };

  useEffect(() => { refresh(); }, []);

  // --- Candidate CRUD ---
  const openAddCand = () => { 
    setEditCand(null); 
    setCandForm({ noUrut: "", nama: "", visi: "", misi: "", fotoUrl: "" }); 
    setCandPhotoFile(null);
    setCandPhotoPreview(null);
    setShowCandModal(true); 
  };
  const openEditCand = (c: Candidate) => { 
    setEditCand(c); 
    setCandForm({ noUrut: String(c.noUrut), nama: c.nama, visi: c.visi, misi: c.misi, fotoUrl: c.fotoUrl || "" }); 
    setCandPhotoFile(null);
    setCandPhotoPreview(c.fotoUrl || null);
    setShowCandModal(true); 
  };

  const handleCandPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCandPhotoFile(file);
    setCandPhotoPreview(URL.createObjectURL(file));
  };

  const saveCand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candForm.noUrut || !candForm.nama || !candForm.visi || !candForm.misi) {
      alert("Semua kolom isian harus diisi!");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("noUrut", candForm.noUrut);
      fd.append("nama", candForm.nama);
      fd.append("visi", candForm.visi);
      fd.append("misi", candForm.misi);
      if (candPhotoFile) fd.append("foto", candPhotoFile);
      else if (candForm.fotoUrl) fd.append("fotoUrl", candForm.fotoUrl);

      const url = editCand ? `/api/voting/candidates/${editCand.id}` : "/api/voting/candidates";
      const method = editCand ? "PUT" : "POST";
      
      await fetch(url, { method, body: fd });
      await refresh(); setShowCandModal(false);
    } finally { setLoading(false); }
  };

  const deleteCand = async (id: string) => {
    await fetch(`/api/voting/candidates/${id}`, { method: "DELETE" });
    await refresh(); setDeleteCandConfirm(null);
  };

  // --- Voter CRUD ---
  const openAddVoter = () => { setEditVoter(null); setVoterForm({ nama: "", nik: "" }); setShowVoterModal(true); };
  const openEditVoter = (v: Voter) => { setEditVoter(v); setVoterForm({ nama: v.nama, nik: v.nik }); setShowVoterModal(true); };

  const saveVoter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voterForm.nama || !voterForm.nik) {
      alert("Semua kolom isian harus diisi!");
      return;
    }
    setLoading(true);
    try {
      if (editVoter) {
        await fetch(`/api/voting/voters/${editVoter.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(voterForm) });
      } else {
        await fetch("/api/voting/voters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(voterForm) });
      }
      await refresh(); setShowVoterModal(false);
    } finally { setLoading(false); }
  };

  const deleteVoter = async (id: string) => {
    await fetch(`/api/voting/voters/${id}`, { method: "DELETE" });
    await refresh(); setDeleteVoterConfirm(null);
  };

  // --- Vote ---
  const handleSearch = async () => {
    const q = searchNik.trim();
    if (!q) {
      setFoundVoter(null);
      setHasSearchedNik(false);
      return;
    }
    setHasSearchedNik(true);
    if (isAdmin) {
      const found = voters.find(v => v.nik === q);
      setFoundVoter(found || null);
      return;
    }
    try {
      const res = await fetch(`/api/voting/voters?nik=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setFoundVoter(data || null);
      } else {
        setFoundVoter(null);
      }
    } catch {
      setFoundVoter(null);
    }
  };

  const submitVote = async () => {
    if (!foundVoter || !confirmVote) return;
    if (!window.confirm("Apakah sudah yakin dengan pilihan anda?")) return;
    setLoading(true);
    try {
      await fetch("/api/voting/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ voterId: foundVoter.id, candidateId: confirmVote }) });
      await refresh();
      setConfirmVote(null); setFoundVoter(null); setSearchNik(""); setHasSearchedNik(false);
      setShowVoteSuccess(true); setTimeout(() => setShowVoteSuccess(false), 4000);
    } finally { setLoading(false); }
  };

  const totalVotes = Array.isArray(candidates) ? candidates.reduce((a, c) => a + c.votes, 0) : 0;
  const inputClass = "glass-input w-full px-5 py-3.5 rounded-2xl text-base";
  const labelClass = "block text-sm font-medium mb-1.5 text-white/80";

  if (!mounted) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h2 className="text-2xl font-bold">Modul Voting</h2>
        {isAdmin && activeTab === "paslon" && (
          <button onClick={openAddCand} className="flex items-center gap-3 bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-2xl text-base font-bold transition-all shadow-lg shadow-blue-500/30">
            <Plus size={18} /> Tambah Paslon
          </button>
        )}
        {isAdmin && activeTab === "pemilih" && (
          <button onClick={openAddVoter} className="flex items-center gap-3 bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-2xl text-base font-bold transition-all shadow-lg shadow-emerald-500/30">
            <Plus size={18} /> Tambah Pemilih
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-3 px-6 py-3.5 rounded-2xl whitespace-nowrap text-base font-bold transition-all ${activeTab === t.id ? "bg-blue-600 text-white shadow-lg" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"}`}>
              <Icon size={18} /> {t.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>

          {/* Tab: Paslon */}
          {activeTab === "paslon" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {candidates.map(c => (
                <GlassCard key={c.id} className="relative overflow-hidden">
                  <div className="flex gap-4">
                    <div className="w-20 h-28 bg-white/10 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {c.fotoUrl ? <img src={c.fotoUrl} alt={c.nama} className="w-full h-full object-cover" /> : <ImageIcon size={28} className="text-white/30" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">No. {c.noUrut}</span>
                      <h3 className="text-base font-bold mt-1">{c.nama}</h3>
                      <p className="text-xs text-white/60 mt-1 line-clamp-1"><strong>Visi:</strong> {c.visi}</p>
                      <p className="text-xs text-white/60 line-clamp-1"><strong>Misi:</strong> {c.misi}</p>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2 mt-3 pt-3 border-t border-white/10">
                      <button onClick={() => openEditCand(c)} className="flex-1 flex items-center justify-center gap-1 text-xs bg-white/10 hover:bg-white/20 py-2 rounded-lg transition-colors"><Pencil size={12} /> Edit</button>
                      <button onClick={() => setDeleteCandConfirm(c.id)} className="flex-1 flex items-center justify-center gap-1 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-300 py-2 rounded-lg transition-colors"><Trash2 size={12} /> Hapus</button>
                    </div>
                  )}
                </GlassCard>
              ))}
              {candidates.length === 0 && <GlassCard className="col-span-2 text-center py-12 text-white/40">Belum ada data paslon</GlassCard>}
            </div>
          )}

          {/* Tab: Pemilih */}
          {activeTab === "pemilih" && (
            <div className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  className="glass-input w-full pl-12 pr-4 py-3.5 rounded-2xl text-base"
                  placeholder={isAdmin ? "Cari pemilih (nama atau NIK)..." : "Cari nama pemilih..."}
                  value={voterSearch}
                  onChange={e => setVoterSearch(e.target.value)}
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40"><Users size={18} /></div>
              </div>
              <GlassCard>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-white/60 text-xs uppercase">
                        <th className="pb-3 pr-4">Nama</th>
                        {isAdmin && <th className="pb-3 pr-4">NIK</th>}
                        <th className="pb-3 pr-4">Status</th>
                        {isAdmin && <th className="pb-3 text-right">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {voters
                        .filter(v =>
                          v.nama.toLowerCase().includes(voterSearch.toLowerCase()) ||
                          (isAdmin && v.nik.includes(voterSearch))
                        )
                        .map(v => (
                        <tr key={v.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="py-3 font-medium pr-4">{v.nama}</td>
                        {isAdmin && <td className="py-3 text-sm font-mono pr-4">{v.nik}</td>}
                        <td className="py-3 pr-4">
                          <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full border font-semibold ${v.hasVoted ? "bg-green-500/20 text-green-300 border-green-500/30" : "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"}`}>
                            {v.hasVoted ? "Sudah Memilih" : "Belum Memilih"}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="py-3">
                            <div className="flex justify-end gap-2">
                              <button onClick={() => openEditVoter(v)} className="p-1.5 hover:bg-white/10 rounded-lg text-blue-300"><Pencil size={13} /></button>
                              <button onClick={() => setDeleteVoterConfirm(v.id)} className="p-1.5 hover:bg-red-500/20 rounded-lg text-red-300"><Trash2 size={13} /></button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                      {voters.length === 0 && <tr><td colSpan={isAdmin ? 4 : 2} className="py-10 text-center text-white/40 text-sm">Belum ada data pemilih</td></tr>}
                    </tbody>
                  </table>
                </div>
              </GlassCard>
            </div>
          )}

          {/* Tab: Bilik Suara */}
          {activeTab === "vote" && (
            <div className="space-y-4 max-w-xl mx-auto">
              <AnimatePresence>
                {showVoteSuccess && (
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                    className="p-4 rounded-xl bg-green-500/20 border border-green-500/30 text-green-300 flex items-center gap-3">
                    <CheckCircle size={20} /> Terima kasih! Suara Anda telah berhasil dicatat.
                  </motion.div>
                )}
              </AnimatePresence>
              <GlassCard>
                <h3 className="font-semibold mb-3">Verifikasi NIK Pemilih</h3>
                <div className="flex gap-2">
                  <input type="text" className={`${inputClass} flex-1`} placeholder="Masukkan NIK terdaftar" value={searchNik} onChange={e => { setSearchNik(e.target.value); setHasSearchedNik(false); }} onKeyDown={e => e.key === "Enter" && handleSearch()} />
                  <button onClick={handleSearch} className="px-6 py-3.5 rounded-2xl bg-blue-500 hover:bg-blue-600 text-base font-bold transition-all shadow-lg">Cari</button>
                </div>
                {foundVoter !== null && (
                  <div className={`mt-3 p-3 rounded-xl text-sm ${foundVoter.hasVoted ? "bg-red-500/20 text-red-300 border border-red-500/30" : "bg-green-500/20 text-green-300 border border-green-500/30"}`}>
                    {foundVoter.hasVoted ? `❌ ${foundVoter.nama} sudah memberikan suara.` : `✅ ${foundVoter.nama} - Status valid, silakan pilih kandidat.`}
                  </div>
                )}
                {foundVoter === null && hasSearchedNik && searchNik && <p className="mt-3 text-sm text-red-300">❌ NIK tidak terdaftar dalam daftar pemilih.</p>}
              </GlassCard>
              {foundVoter && !foundVoter.hasVoted && (
                <div className="grid grid-cols-1 gap-3">
                  {candidates.map(c => (
                    <motion.div key={c.id} whileHover={{ scale: 1.01 }}>
                      <GlassCard className={`cursor-pointer transition-all ${confirmVote === c.id ? "border-blue-400 bg-blue-500/10" : "hover:border-white/20"}`} onClick={() => setConfirmVote(confirmVote === c.id ? null : c.id)}>
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-xl bg-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {c.fotoUrl ? <img src={c.fotoUrl} alt={c.nama} className="w-full h-full object-cover" /> : <ImageIcon size={20} className="text-white/30" />}
                          </div>
                          <div className="flex-1">
                            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">No. {c.noUrut}</span>
                            <p className="font-semibold mt-1">{c.nama}</p>
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${confirmVote === c.id ? "bg-blue-500 border-blue-500" : "border-white/30"}`}>
                            {confirmVote === c.id && <div className="w-2 h-2 bg-white rounded-full" />}
                          </div>
                        </div>
                      </GlassCard>
                    </motion.div>
                  ))}
                  {confirmVote && (
                    <button onClick={submitVote} disabled={loading}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-500 to-violet-500 text-white font-bold text-base transition-all shadow-xl disabled:opacity-60">
                      {loading ? "Memproses..." : "✔ Konfirmasi Pilihan"}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tab: Hasil */}
          {activeTab === "hasil" && (
            <div className="space-y-4">
              <GlassCard>
                <h3 className="font-semibold mb-1">Total Suara Masuk</h3>
                <p className="text-3xl font-bold">{totalVotes} <span className="text-lg font-normal text-white/50">suara</span></p>
                <p className="text-sm text-white/50 mt-1">{voters.filter(v => v.hasVoted).length} dari {voters.length} pemilih terdaftar</p>
              </GlassCard>
              {candidates.sort((a, b) => b.votes - a.votes).map((c, i) => {
                const pct = totalVotes > 0 ? Math.round((c.votes / totalVotes) * 100) : 0;
                return (
                  <GlassCard key={c.id}>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        {i === 0 && totalVotes > 0 && <span className="text-yellow-400 text-lg">🏆</span>}
                        <span className="font-semibold">{c.nama}</span>
                        <span className="text-xs text-white/50">No. {c.noUrut}</span>
                      </div>
                      <span className="text-lg font-bold">{c.votes} suara ({pct}%)</span>
                    </div>
                    <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }}
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500" />
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}

          {/* Tab: Laporan */}
          {activeTab === "laporan" && (
            <div className="space-y-6">
              <GlassCard className="overflow-hidden">
                <div className="text-center border-b border-white/10 pb-6 mb-6">
                  <h3 className="text-lg font-bold">Laporan Rekapitulasi Hasil Pemilihan Ketua {identity.rt_name} {identity.rw_name}</h3>
                  <p className="text-white/50 text-sm mt-1">Sistem Manajemen {identity.app_title}</p>
                  {isAdmin && (
                    <div className="mt-4 flex justify-center items-center gap-3">
                      <label className="text-sm text-white/70">Set Tanggal Pemilihan:</label>
                      <input 
                        type="date" 
                        className="glass-input px-3 py-1.5 rounded-lg text-sm" 
                        value={electionDate} 
                        onChange={async (e) => {
                          const val = e.target.value;
                          setElectionDate(val);
                          await fetch("/api/voting/config", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({ electionDate: val }) });
                        }} 
                      />
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div className="space-y-3">
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-white/50">Nama Kegiatan</span>
                      <span className="font-medium text-right">Pemilihan Ketua {identity.rt_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-white/50">Hari / Tanggal</span>
                      <span className="font-medium text-right">{electionDate ? new Date(electionDate).toLocaleDateString("id-ID", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "-"}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-white/50">Metode</span>
                      <span className="font-medium text-right">Pemilihan secara Digital (eVote)</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-white/50">Total Pemilih Terdaftar</span>
                      <span className="font-medium text-right">{voters.length} Orang</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-white/50">Suara Masuk</span>
                      <span className="font-medium text-right">{totalVotes} Suara</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-white/50">Tingkat Partisipasi</span>
                      <span className="font-medium text-right">{voters.length > 0 ? Math.round((totalVotes/voters.length)*100) : 0}%</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <h4 className="font-bold mb-4 text-center">Grafik Perolehan Suara</h4>
                  <div className="space-y-4 max-w-lg mx-auto">
                    {candidates.sort((a,b) => b.votes - a.votes).map(c => {
                      const pct = totalVotes > 0 ? Math.round((c.votes / totalVotes) * 100) : 0;
                      return (
                        <div key={c.id}>
                          <div className="flex justify-between text-xs mb-1 font-medium">
                            <span>{c.nama} (No. {c.noUrut})</span>
                            <span>{c.votes} Suara ({pct}%)</span>
                          </div>
                          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} className="h-full bg-blue-500 rounded-full" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-10 mt-12 text-center text-sm italic">
                  <div className="pt-20 border-t border-white/20">Ketua {identity.rw_name}</div>
                  <div className="pt-20 border-t border-white/20">Ketua {identity.rt_name}</div>
                </div>

                {isAdmin && (
                  <button onClick={() => {
                    if (!electionDate) { alert("Harap isi Tanggal Pemilihan terlebih dahulu!"); return; }
                    const win = window.open("", "_blank");
                    if (!win) return;
                    const date = new Date().toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' });
                    const candRows = candidates.sort((a,b) => b.votes - a.votes).map(c => `
                      <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${c.noUrut}</td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${c.nama}</td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${c.votes} Suara</td>
                      </tr>
                    `).join("");
  
                    win.document.write(`
                      <html><head><title>Laporan Rekapitulasi</title>
                      <style>
                        body { font-family: Arial, sans-serif; padding: 40px; color: #333; line-height: 1.6; }
                        .info-table { width: 100%; margin-bottom: 30px; }
                        .info-table td { padding: 5px 0; }
                        .results-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        .results-table th { background: #f8f9fa; padding: 10px; text-align: left; border-bottom: 2px solid #ddd; }
                        .footer { margin-top: 60px; width: 100%; }
                        .footer td { width: 50%; text-align: center; padding-top: 80px; font-weight: bold; }
                      </style></head>
                      <body>
                        <table style="width: 100%; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 30px;">
                          <tr>
                            <td style="width: 100px; text-align: left; vertical-align: middle;">
                              <img src="/logo-bekasi.png" style="width: 80px; height: auto;" />
                            </td>
                            <td style="text-align: center; vertical-align: middle;">
                              <h1 style="font-size: 20px; margin: 0;">LAPORAN REKAPITULASI HASIL PEMILIHAN KETUA ${identity.rt_name} ${identity.rw_name}</h1>
                              <p style="margin: 5px 0 0 0;">${identity.app_title} - Digital Voting System</p>
                            </td>
                            <td style="width: 100px;"></td>
                          </tr>
                        </table>
                        <table class="info-table">
                          <tr><td width="150">Nama Kegiatan</td><td>: Pemilihan Ketua ${identity.rt_name}</td></tr>
                          <tr><td>Hari / Tanggal</td><td>: ${new Date(electionDate).toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
                          <tr><td>Metode</td><td>: Pemilihan secara Digital (eVote)</td></tr>
                          <tr><td>Total Pemilih</td><td>: ${voters.length} Orang</td></tr>
                          <tr><td>Total Suara</td><td>: ${totalVotes} Suara</td></tr>
                        </table>
                        <h3>Hasil Perolehan Suara:</h3>
                        <table class="results-table">
                          <thead><tr><th>No. Urut</th><th>Nama Calon</th><th style="text-align: right;">Perolehan</th></tr></thead>
                          <tbody>${candRows}</tbody>
                        </table>
                        <div style="text-align: right; margin-top: 40px;">Bekasi, ${date}</div>
                        <table class="footer">
                          <tr>
                            <td>Mengetahui,<br/>Ketua ${identity.rw_name}<br/><br/><br/><br/>( ........................... )</td>
                            <td>Hormat kami,<br/>Ketua ${identity.rt_name}<br/><br/><br/><br/>( ........................... )</td>
                          </tr>
                        </table>
                      </body></html>
                    `);
                    win.document.close();
                    win.focus();
                    setTimeout(() => win.print(), 500);
                  }} className="w-full mt-8 py-4 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-bold text-base transition-all shadow-lg flex items-center justify-center gap-3">
                    <History size={18} /> Cetak PDF
                  </button>
                )}
              </GlassCard>

              <GlassCard>
                <h3 className="font-semibold mb-4">Log Aktivitas Terakhir</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {logs.length === 0 && <p className="text-white/40 text-sm text-center py-6">Belum ada aktivitas</p>}
                  {logs.map(l => (
                    <div key={l.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
                      <CheckCircle size={14} className="text-green-400 flex-shrink-0" />
                      <span className="text-sm flex-1">{l.message}</span>
                      <span className="text-xs text-white/40 flex-shrink-0">{l.timestamp}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          )}

        </motion.div>
      </AnimatePresence>

      {/* Modal Paslon */}
      <AnimatePresence>
        {showCandModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => setShowCandModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold">{editCand ? "Edit Paslon" : "Tambah Paslon"}</h3>
                <button onClick={() => setShowCandModal(false)} className="text-white/50 hover:text-white"><X size={20} /></button>
              </div>
              <form onSubmit={saveCand}>
                <div className="space-y-3">
                  <div>
                    <label className={labelClass}>No. Urut</label>
                    <input required type="number" className={inputClass} value={candForm.noUrut} onChange={e => setCandForm(f => ({ ...f, noUrut: e.target.value }))} />
                  </div>
                  <div>
                    <label className={labelClass}>Nama Paslon</label>
                    <input required type="text" className={inputClass} value={candForm.nama} onChange={e => setCandForm(f => ({ ...f, nama: e.target.value }))} />
                  </div>
                  <div>
                    <label className={labelClass}>Visi</label>
                    <input required type="text" className={inputClass} value={candForm.visi} onChange={e => setCandForm(f => ({ ...f, visi: e.target.value }))} />
                  </div>
                  <div>
                    <label className={labelClass}>Misi</label>
                    <input required type="text" className={inputClass} value={candForm.misi} onChange={e => setCandForm(f => ({ ...f, misi: e.target.value }))} />
                  </div>
                  <div>
                    <label className={labelClass}>Upload Foto</label>
                    <input ref={candFileRef} type="file" accept="image/*" className="hidden" onChange={handleCandPhoto} />
                    <button type="button" onClick={() => candFileRef.current?.click()} className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl border border-dashed border-white/20 text-base text-white/60 hover:border-white/40 hover:text-white/80 transition-all">
                      <Upload className="w-5 h-5" /> {candPhotoFile ? candPhotoFile.name : "Klik untuk upload foto"}
                    </button>
                    {candPhotoPreview && <img src={candPhotoPreview} alt="preview" className="mt-2 w-20 h-28 object-cover rounded-xl mx-auto" />}
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <button type="button" onClick={() => setShowCandModal(false)} className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold">Batal</button>
                  <button type="submit" disabled={loading} className="flex-1 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-base font-bold shadow-lg disabled:opacity-60">{loading ? "Menyimpan..." : "Simpan"}</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Pemilih */}
      <AnimatePresence>
        {showVoterModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => setShowVoterModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="glass-card w-full max-w-sm max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold">{editVoter ? "Edit Pemilih" : "Tambah Pemilih"}</h3>
                <button onClick={() => setShowVoterModal(false)} className="text-white/50 hover:text-white"><X size={20} /></button>
              </div>
              <form onSubmit={saveVoter}>
                <div className="space-y-3">
                  <div><label className={labelClass}>Nama Lengkap</label><input required type="text" className={inputClass} value={voterForm.nama} onChange={e => setVoterForm(f => ({ ...f, nama: e.target.value }))} /></div>
                  <div><label className={labelClass}>NIK</label><input required type="text" className={inputClass} value={voterForm.nik} onChange={e => setVoterForm(f => ({ ...f, nik: e.target.value }))} /></div>
                </div>
                <div className="flex gap-4 mt-8">
                  <button type="button" onClick={() => setShowVoterModal(false)} className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold">Batal</button>
                  <button type="submit" disabled={loading} className="flex-1 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-base font-bold shadow-lg disabled:opacity-60">{loading ? "Menyimpan..." : "Simpan"}</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Konfirmasi Hapus Paslon/Pemilih */}
      <AnimatePresence>
        {(deleteCandConfirm || deleteVoterConfirm) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => { setDeleteCandConfirm(null); setDeleteVoterConfirm(null); }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-card w-full max-w-sm text-center" onClick={e => e.stopPropagation()}>
              <div className="w-14 h-14 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4 text-red-400"><Trash2 size={24} /></div>
              <h3 className="text-lg font-bold">Hapus Data?</h3>
              <p className="text-white/50 text-sm mt-2">Tindakan ini tidak dapat dibatalkan.</p>
              <div className="flex gap-3 mt-6">
                <button onClick={() => { setDeleteCandConfirm(null); setDeleteVoterConfirm(null); }} className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-sm font-semibold">Batal</button>
                <button onClick={() => { if (deleteCandConfirm) deleteCand(deleteCandConfirm); if (deleteVoterConfirm) deleteVoter(deleteVoterConfirm); }} className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold">Hapus</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
