"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Search, Plus, Edit, Trash2, X, ChevronDown, Eye } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

interface Warga {
  id: string; nama: string; nik: string; tempatLahir: string;
  tanggalLahir: string; jenisKelamin: string; agama: string;
  pendidikan: string; pekerjaan: string; golonganDarah: string;
  statusPerkawinan: string; tanggalPerkawinan?: string | null;
  statusHubungan: string; kewarganegaraan: string; ayah: string; ibu: string;
  alamat: string; noHp?: string | null; kartuKeluarga?: {
    noKK: string; namaKepalaKeluarga: string; alamat: string;
    rtRw: string; kodePos: string; desaKelurahan: string;
    kecamatan: string; kabupatenKota: string; provinsi: string;
  } | null;
}

const emptyForm = {
  noKK: "", namaKepalaKeluarga: "", alamatKK: "", rtRw: "", kodePos: "",
  desaKelurahan: "", kecamatan: "", kabupatenKota: "", provinsi: "",
  nama: "", nik: "", jenisKelamin: "", tempatLahir: "", tanggalLahir: "",
  agama: "", pendidikan: "", pekerjaan: "", golonganDarah: "",
  statusPerkawinan: "", tanggalPerkawinan: "", statusHubungan: "",
  kewarganegaraan: "WNI", ayah: "", ibu: "", alamat: "", noHp: "",
};

export default function WargaView({ initialWarga = [], userRole }: { initialWarga: any[]; userRole: string }) {
  const [wargaList, setWargaList] = useState<Warga[]>(initialWarga);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const isAdmin = userRole === "admin";
  const canAddWarga = userRole === "admin" || userRole === "sekretaris";

  const [familyMembers, setFamilyMembers] = useState<Warga[]>([]);

  // SMART AUTO-FILL: Check for existing KK when noKK changes
  useEffect(() => {
    if (!editId && form.noKK && form.noKK.length >= 5) {
      const existingMember = wargaList.find(w => w.kartuKeluarga?.noKK === form.noKK);
      if (existingMember && existingMember.kartuKeluarga) {
        const kk = existingMember.kartuKeluarga;
        setForm(prev => ({
          ...prev,
          namaKepalaKeluarga: kk.namaKepalaKeluarga || prev.namaKepalaKeluarga,
          alamatKK: kk.alamat || prev.alamatKK,
          rtRw: kk.rtRw || prev.rtRw,
          kodePos: kk.kodePos || prev.kodePos,
          desaKelurahan: kk.desaKelurahan || prev.desaKelurahan,
          kecamatan: kk.kecamatan || prev.kecamatan,
          kabupatenKota: kk.kabupatenKota || prev.kabupatenKota,
          provinsi: kk.provinsi || prev.provinsi,
        }));
      }
    }
  }, [form.noKK, editId, wargaList]);

  const filtered = wargaList.filter(w => {
    const s = search.toLowerCase();
    const namaMatch = w.nama?.toLowerCase().includes(s) ?? false;
    const nikMatch = w.nik?.includes(search) ?? false;
    const kkMatch = w.kartuKeluarga?.noKK?.includes(search) ?? false;
    const alamatMatch = w.alamat?.toLowerCase().includes(s) ?? false;
    return namaMatch || nikMatch || kkMatch || alamatMatch;
  });

  const isFormValid = useMemo(() => {
    const requiredBaseFields = [
      "noKK", "namaKepalaKeluarga", "alamatKK", "rtRw", "kodePos",
      "desaKelurahan", "kecamatan", "kabupatenKota", "provinsi",
      "nama", "nik", "jenisKelamin", "tempatLahir", "tanggalLahir",
      "agama", "pendidikan", "pekerjaan", "golonganDarah",
      "statusPerkawinan", "statusHubungan", "kewarganegaraan", "ayah", "ibu"
    ];
    
    const cleanNik = form.nik.replace(/\s/g, "");
    const isNikValid = cleanNik.length === 16 && /^\d+$/.test(cleanNik);
    
    const allBaseFilled = requiredBaseFields.every(field => {
      const val = (form as any)[field];
      return val !== undefined && val !== null && String(val).trim() !== "";
    });

    // Tanggal Perkawinan is only required if status is NOT "Belum Kawin"
    // If "Belum Kawin" is selected, the date is not required (and disabled).
    const marriageDateOk = form.statusPerkawinan === "Belum Kawin" || (form.tanggalPerkawinan && form.tanggalPerkawinan.trim() !== "");

    return isNikValid && allBaseFilled && marriageDateOk;
  }, [form]);

  // Diagnostic logging for form validity
  useEffect(() => {
    const requiredBaseFields = [
      "noKK", "namaKepalaKeluarga", "alamatKK", "rtRw", "kodePos",
      "desaKelurahan", "kecamatan", "kabupatenKota", "provinsi",
      "nama", "nik", "jenisKelamin", "tempatLahir", "tanggalLahir",
      "agama", "pendidikan", "pekerjaan", "golonganDarah",
      "statusPerkawinan", "statusHubungan", "kewarganegaraan", "ayah", "ibu"
    ];
    
    const missing = requiredBaseFields.filter(f => !(form as any)[f] || String((form as any)[f]).trim() === "");
    const cleanNik = form.nik.replace(/\s/g, "");
    const nikStatus = (cleanNik.length === 16 && /^\d+$/.test(cleanNik)) ? "OK" : "Invalid (Must be 16 digits)";
    
    const marriageDateRequired = form.statusPerkawinan !== "" && form.statusPerkawinan !== "Belum Kawin";
    const marriageDateFilled = form.tanggalPerkawinan && form.tanggalPerkawinan.trim() !== "";
    const marriageStatus = (!marriageDateRequired || marriageDateFilled) ? "OK" : "Marriage Date Missing";

    if (missing.length > 0 || nikStatus !== "OK" || marriageStatus !== "OK") {
      console.log("Validation Status:", {
        missingFields: missing,
        nik: nikStatus,
        marriageDate: marriageStatus,
        isOverallValid: (missing.length === 0 && nikStatus === "OK" && marriageStatus === "OK")
      });
    } else {
      console.log("Form is VALID - Button should be active.");
    }
  }, [form]);

  const openAdd = () => { 
    setEditId(null); 
    setForm(emptyForm); 
    setFamilyMembers([]);
    setIsViewOnly(false);
    setShowModal(true); 
  };
  
  const openView = (w: Warga) => {
    setEditId(w.id);
    setIsViewOnly(true);
    const members = wargaList.filter(m => m.kartuKeluarga?.noKK === w.kartuKeluarga?.noKK);
    setFamilyMembers(members);
    setForm({
      noKK: w.kartuKeluarga?.noKK || "",
      namaKepalaKeluarga: w.kartuKeluarga?.namaKepalaKeluarga || "",
      alamatKK: w.kartuKeluarga?.alamat || "",
      rtRw: w.kartuKeluarga?.rtRw || "",
      kodePos: w.kartuKeluarga?.kodePos || "",
      desaKelurahan: w.kartuKeluarga?.desaKelurahan || "",
      kecamatan: w.kartuKeluarga?.kecamatan || "",
      kabupatenKota: w.kartuKeluarga?.kabupatenKota || "",
      provinsi: w.kartuKeluarga?.provinsi || "" as any,
      nama: w.nama,
      nik: w.nik,
      jenisKelamin: w.jenisKelamin,
      tempatLahir: w.tempatLahir,
      tanggalLahir: w.tanggalLahir?.split("T")[0] || "",
      agama: w.agama,
      pendidikan: w.pendidikan,
      pekerjaan: w.pekerjaan,
      golonganDarah: w.golonganDarah || "",
      statusPerkawinan: w.statusPerkawinan || "",
      tanggalPerkawinan: w.tanggalPerkawinan ? w.tanggalPerkawinan.split("T")[0] : "",
      statusHubungan: w.statusHubungan || "",
      kewarganegaraan: w.kewarganegaraan || "WNI",
      ayah: w.ayah || "",
      ibu: w.ibu || "",
      alamat: w.alamat,
      noHp: w.noHp || "",
    });
    setShowModal(true);
  };
  
  const openEdit = (w: Warga) => {
    setEditId(w.id);
    setIsViewOnly(false);
    const members = wargaList.filter(m => m.kartuKeluarga?.noKK === w.kartuKeluarga?.noKK);
    setFamilyMembers(members);

    setForm({
      noKK: w.kartuKeluarga?.noKK || "",
      namaKepalaKeluarga: w.kartuKeluarga?.namaKepalaKeluarga || "",
      alamatKK: w.kartuKeluarga?.alamat || "",
      rtRw: w.kartuKeluarga?.rtRw || "",
      kodePos: w.kartuKeluarga?.kodePos || "",
      desaKelurahan: w.kartuKeluarga?.desaKelurahan || "",
      kecamatan: w.kartuKeluarga?.kecamatan || "",
      kabupatenKota: w.kartuKeluarga?.kabupatenKota || "",
      provinsi: w.kartuKeluarga?.provinsi || "",
      nama: w.nama,
      nik: w.nik,
      jenisKelamin: w.jenisKelamin,
      tempatLahir: w.tempatLahir,
      tanggalLahir: w.tanggalLahir?.split("T")[0] || "",
      agama: w.agama,
      pendidikan: w.pendidikan,
      pekerjaan: w.pekerjaan,
      golonganDarah: w.golonganDarah || "",
      statusPerkawinan: w.statusPerkawinan || "",
      tanggalPerkawinan: w.tanggalPerkawinan ? w.tanggalPerkawinan.split("T")[0] : "",
      statusHubungan: w.statusHubungan || "",
      kewarganegaraan: w.kewarganegaraan || "WNI",
      ayah: w.ayah || "",
      ibu: w.ibu || "",
      alamat: w.alamat,
      noHp: w.noHp || "",
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!isFormValid) return;
    setLoading(true);
    
    const payload = { 
      ...form, 
      alamat: form.alamatKK,
      tanggalLahir: new Date(form.tanggalLahir).toISOString(),
      tanggalPerkawinan: form.tanggalPerkawinan ? new Date(form.tanggalPerkawinan).toISOString() : null
    };

    try {
      if (editId) {
        const res = await fetch(`/api/warga/${editId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const updated = await res.json();
        setWargaList(wargaList.map(w => w.id === editId ? updated : w));
        // Update family members list in view too
        setFamilyMembers(familyMembers.map(m => m.id === editId ? updated : m));
      } else {
        const res = await fetch("/api/warga", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const created = await res.json();
        setWargaList([...wargaList, created]);
      }
      setShowModal(false);
    } catch (error) {
      console.error(error);
      alert("Gagal menyimpan data.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus data warga ini?")) return;
    await fetch(`/api/warga/${id}`, { method: "DELETE" });
    setWargaList(wargaList.filter(w => w.id !== id));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><Users className="w-6 h-6 text-blue-400" /> Data Warga</h2>
          <p className="text-white/60 text-sm mt-1">{wargaList.length} warga terdaftar</p>
        </div>
        {canAddWarga && (
          <button onClick={openAdd} className="flex items-center gap-3 px-6 py-3 rounded-2xl text-base font-bold text-white transition-all shadow-lg shadow-indigo-500/30" style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
            <Plus className="w-4 h-4" /> Tambah Warga
          </button>
        )}
      </div>

      <GlassCard>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input className="glass-input w-full pl-12 pr-6 py-4 rounded-2xl text-base" placeholder={isAdmin ? "Cari nama, NIK, atau No KK..." : "Cari nama..."} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs uppercase text-white/50 border-b border-white/10">
              <th className="text-left py-3 px-2">Nama</th>
              {isAdmin && (
                <>
                  <th className="text-left py-3 px-2">NIK</th>
                  <th className="text-left py-3 px-2 hidden lg:table-cell">No KK</th>
                  <th className="text-left py-3 px-2 hidden md:table-cell">Alamat</th>
                  <th className="text-right py-3 px-2">Aksi</th>
                </>
              )}
            </tr></thead>
            <tbody>
              {!isAdmin && search.trim().length < 3 ? (
                <tr><td className="text-center py-8 text-white/40">Silakan gunakan kolom pencarian untuk mencari data warga (minimal 3 karakter).</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={isAdmin ? 5 : 1} className="text-center py-8 text-white/40">Tidak ada data warga.</td></tr>
              ) : filtered.map(w => (
                <tr key={w.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="py-3 px-2 font-medium">{w.nama}</td>
                  {isAdmin && (
                    <>
                      <td className="py-3 px-2 text-white/60 font-mono text-xs">{w.nik}</td>
                      <td className="py-3 px-2 text-white/60 font-mono text-xs hidden lg:table-cell">{w.kartuKeluarga?.noKK || "—"}</td>
                      <td className="py-3 px-2 text-white/60 hidden md:table-cell max-w-[200px] truncate">{w.alamat}</td>
                      <td className="py-3 px-2 text-right">
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => openEdit(w)} className="p-1.5 rounded-lg hover:bg-blue-500/20 text-blue-400 transition-colors"><Edit className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(w.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Modal Multi-Mode */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 overflow-y-auto">
            {editId ? (
              // EDIT MODE: KK TEMPLATE
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white border border-black/10 w-full max-w-[1200px] rounded-sm overflow-hidden shadow-2xl my-8 text-black font-serif">
                <div className="p-10 bg-white min-h-[1000px] flex flex-col">
                  {/* Header Section */}
                  <div className="flex justify-between items-start mb-8 border-b-2 border-black pb-4">
                    <div className="flex items-center gap-6">
                      <img src="/garuda-pancasila.png" alt="Garuda" className="w-24 h-24 object-contain" />
                      <div>
                        <h1 className="text-4xl font-bold tracking-widest uppercase">Kartu Keluarga</h1>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-lg font-bold">No.</span>
                          <input 
                            className="bg-transparent border-none focus:ring-0 outline-none p-0 text-2xl font-bold w-[400px] border-b border-black/10"
                            placeholder="................................"
                            value={form.noKK}
                            readOnly={isViewOnly}
                            onChange={e => setForm({ ...form, noKK: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                    <button onClick={() => setShowModal(false)} className="p-2 rounded-full hover:bg-black/5 text-black/20 hover:text-black print:hidden">
                      <X className="w-8 h-8" />
                    </button>
                  </div>

                  {/* Info Grid */}
                  <div className="grid grid-cols-2 gap-x-20 mb-6 text-[13px]">
                    <div className="space-y-1">
                      <KKInfo label="Nama Kepala Keluarga" value={form.namaKepalaKeluarga} readOnly={isViewOnly} onChange={v => setForm({...form, namaKepalaKeluarga: v})} />
                      <KKInfo label="Alamat" value={form.alamatKK} readOnly={isViewOnly} onChange={v => setForm({...form, alamatKK: v})} />
                      <KKInfo label="RT/RW" value={form.rtRw} readOnly={isViewOnly} onChange={v => setForm({...form, rtRw: v})} />
                      <KKInfo label="Kode Pos" value={form.kodePos} readOnly={isViewOnly} onChange={v => setForm({...form, kodePos: v})} />
                    </div>
                    <div className="space-y-1">
                      <KKInfo label="Desa/Kelurahan" value={form.desaKelurahan} readOnly={isViewOnly} onChange={v => setForm({...form, desaKelurahan: v})} />
                      <KKInfo label="Kecamatan" value={form.kecamatan} readOnly={isViewOnly} onChange={v => setForm({...form, kecamatan: v})} />
                      <KKInfo label="Kabupaten/Kota" value={form.kabupatenKota} readOnly={isViewOnly} onChange={v => setForm({...form, kabupatenKota: v})} />
                      <KKInfo label="Provinsi" value={form.provinsi} readOnly={isViewOnly} onChange={v => setForm({...form, provinsi: v})} />
                    </div>
                  </div>

                  {/* TABLE I */}
                  <div className="mb-6">
                    <table className="w-full border-collapse border-[1.5px] border-black text-[11px]">
                      <thead>
                        <tr className="bg-gray-50 text-center font-bold">
                          <th className="border border-black p-1 w-8">No</th>
                          <th className="border border-black p-1">Nama Lengkap</th>
                          <th className="border border-black p-1">NIK</th>
                          <th className="border border-black p-1">Jenis Kelamin</th>
                          <th className="border border-black p-1">Tempat Lahir</th>
                          <th className="border border-black p-1">Tanggal Lahir</th>
                          <th className="border border-black p-1">Agama</th>
                          <th className="border border-black p-1">Pendidikan</th>
                          <th className="border border-black p-1">Jenis Pekerjaan</th>
                          <th className="border border-black p-1">Gol. Darah</th>
                        </tr>
                        <tr className="bg-gray-100 text-[9px] h-4">
                          <td className="border border-black text-center italic"></td>
                          <td className="border border-black text-center italic">(2)</td>
                          <td className="border border-black text-center italic">(3)</td>
                          <td className="border border-black text-center italic">(4)</td>
                          <td className="border border-black text-center italic">(5)</td>
                          <td className="border border-black text-center italic">(6)</td>
                          <td className="border border-black text-center italic">(7)</td>
                          <td className="border border-black text-center italic">(8)</td>
                          <td className="border border-black text-center italic">(9)</td>
                          <td className="border border-black text-center italic">(10)</td>
                        </tr>
                      </thead>
                      <tbody>
                        {[...Array(10)].map((_, i) => {
                          const member = familyMembers[i];
                          const isCurrent = member?.id === editId;
                          
                          if (isCurrent && !isViewOnly) {
                            return (
                              <tr key={i} className="h-8 bg-yellow-50">
                                <td className="border border-black text-center font-bold">{i + 1}</td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 uppercase font-bold text-[10px]" value={form.nama} onChange={e => setForm({...form, nama: e.target.value})} /></td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 text-center font-mono" value={form.nik} onChange={e => setForm({...form, nik: e.target.value})} /></td>
                                <td className="border border-black p-0"><select className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.jenisKelamin} onChange={e => setForm({...form, jenisKelamin: e.target.value})}><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select></td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.tempatLahir} onChange={e => setForm({...form, tempatLahir: e.target.value})} /></td>
                                <td className="border border-black p-0"><input type="date" className="w-full h-full bg-transparent border-none outline-none px-1 text-[9px]" value={form.tanggalLahir} onChange={e => setForm({...form, tanggalLahir: e.target.value})} /></td>
                                <td className="border border-black p-0"><select className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.agama} onChange={e => setForm({...form, agama: e.target.value})}><option value="Islam">Islam</option><option value="Kristen">Kristen</option><option value="Katolik">Katolik</option><option value="Hindu">Hindu</option><option value="Buddha">Buddha</option><option value="Konghucu">Konghucu</option></select></td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.pendidikan} onChange={e => setForm({...form, pendidikan: e.target.value})} /></td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.pekerjaan} onChange={e => setForm({...form, pekerjaan: e.target.value})} /></td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 text-center uppercase text-[9px]" value={form.golonganDarah} onChange={e => setForm({...form, golonganDarah: e.target.value})} /></td>
                              </tr>
                            );
                          }

                          return (
                            <tr key={i} className={`h-8 ${isCurrent ? 'bg-yellow-50/50' : ''}`}>
                              <td className="border border-black text-center font-bold">{i + 1}</td>
                              <td className="border border-black px-1 uppercase font-bold text-[10px]">{member?.nama || ""}</td>
                              <td className="border border-black text-center font-mono">{member?.nik || ""}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.jenisKelamin || ""}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.tempatLahir || ""}</td>
                              <td className="border border-black text-center text-[9px]">{member?.tanggalLahir ? new Date(member.tanggalLahir).toLocaleDateString("id-ID") : ""}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.agama || ""}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.pendidikan || ""}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.pekerjaan || ""}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.golonganDarah || ""}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* TABLE II */}
                  <div className="mb-10">
                    <table className="w-full border-collapse border-[1.5px] border-black text-[11px]">
                      <thead>
                        <tr className="bg-gray-50 text-center font-bold">
                          <th className="border border-black p-1 w-8">No</th>
                          <th className="border border-black p-1">Status Perkawinan</th>
                          <th className="border border-black p-1">Tanggal Perkawinan</th>
                          <th className="border border-black p-1">Status Hubungan</th>
                          <th className="border border-black p-1">Kewarganegaraan</th>
                          <th className="border border-black p-1" colSpan={2}>Dokumen Imigrasi</th>
                          <th className="border border-black p-1" colSpan={2}>Nama Orang Tua</th>
                        </tr>
                        <tr className="bg-gray-50 text-[9px]">
                          <th className="border border-black p-0.5"></th>
                          <th className="border border-black p-0.5"></th>
                          <th className="border border-black p-0.5"></th>
                          <th className="border border-black p-0.5"></th>
                          <th className="border border-black p-0.5"></th>
                          <th className="border border-black p-0.5 font-normal">No. Paspor</th>
                          <th className="border border-black p-0.5 font-normal">No. KITAS/KITAP</th>
                          <th className="border border-black p-0.5 font-normal">Ayah</th>
                          <th className="border border-black p-0.5 font-normal">Ibu</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...Array(10)].map((_, i) => {
                          const member = familyMembers[i];
                          const isCurrent = member?.id === editId;

                          if (isCurrent && !isViewOnly) {
                            return (
                              <tr key={i} className="h-8 bg-yellow-50">
                                <td className="border border-black text-center font-bold">{i + 1}</td>
                                <td className="border border-black p-0"><select className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.statusPerkawinan} onChange={e => setForm({...form, statusPerkawinan: e.target.value, ...(e.target.value === "Belum Kawin" ? { tanggalPerkawinan: "" } : {})})}><option value="Belum Kawin">Belum Kawin</option><option value="Kawin">Kawin</option><option value="Cerai Hidup">Cerai Hidup</option><option value="Cerai Mati">Cerai Mati</option></select></td>
                                <td className="border border-black p-0"><input type="date" className="w-full h-full bg-transparent border-none outline-none px-1 text-[9px] disabled:opacity-30" value={form.tanggalPerkawinan} disabled={form.statusPerkawinan === "Belum Kawin"} onChange={e => setForm({...form, tanggalPerkawinan: e.target.value})} /></td>
                                <td className="border border-black p-0"><select className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.statusHubungan} onChange={e => setForm({...form, statusHubungan: e.target.value})}><option value="Kepala Keluarga">Kepala Keluarga</option><option value="Istri">Istri</option><option value="Anak">Anak</option><option value="Mertua">Mertua</option><option value="Orang Tua">Orang Tua</option><option value="Cucu">Cucu</option><option value="Famili Lain">Famili Lain</option></select></td>
                                <td className="border border-black p-0"><select className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.kewarganegaraan} onChange={e => setForm({...form, kewarganegaraan: e.target.value})}><option value="WNI">WNI</option><option value="WNA">WNA</option></select></td>
                                <td className="border border-black text-center">-</td>
                                <td className="border border-black text-center">-</td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.ayah} onChange={e => setForm({...form, ayah: e.target.value})} /></td>
                                <td className="border border-black p-0"><input className="w-full h-full bg-transparent border-none outline-none px-1 uppercase text-[9px]" value={form.ibu} onChange={e => setForm({...form, ibu: e.target.value})} /></td>
                              </tr>
                            );
                          }

                          return (
                            <tr key={i} className={`h-8 ${isCurrent ? 'bg-yellow-50/50' : ''}`}>
                              <td className="border border-black text-center font-bold">{i + 1}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.statusPerkawinan || ""}</td>
                              <td className="border border-black text-center text-[9px]">{member?.tanggalPerkawinan ? new Date(member.tanggalPerkawinan).toLocaleDateString("id-ID") : "-"}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.statusHubungan || ""}</td>
                              <td className="border border-black text-center uppercase text-[9px]">{member?.kewarganegaraan || ""}</td>
                              <td className="border border-black text-center">-</td>
                              <td className="border border-black text-center">-</td>
                              <td className="border border-black px-1 uppercase text-[9px]">{member?.ayah || ""}</td>
                              <td className="border border-black px-1 uppercase text-[9px]">{member?.ibu || ""}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Footer Section */}
                  <div className="mt-auto grid grid-cols-3 text-center text-[12px] pb-10">
                    <div className="space-y-16 text-left pl-4">
                      <p>Dikeluarkan Tanggal: {new Date().toLocaleDateString("id-ID")}</p>
                      <div className="flex flex-col items-center w-48">
                        <p className="font-bold border-b border-black w-full text-center">KEPALA KELUARGA</p>
                        <p className="text-[10px] mt-1 italic text-center">Tanda Tangan/Cap Jempol</p>
                      </div>
                    </div>
                    <div className="flex items-end justify-center pb-2">
                      <div className="w-20 h-20 border border-black/20 flex items-center justify-center text-[10px] text-black/20">QR CODE</div>
                    </div>
                    <div className="space-y-16">
                      <div className="text-left pl-10">
                        <p>Kepala Dinas Kependudukan dan</p>
                        <p>Pencatatan Sipil Kota Bekasi</p>
                      </div>
                      <div className="text-left pl-10">
                        <p className="font-bold underline uppercase">Dr. TAUFIQ RACHMAT HIDAYAT AP., M.Si</p>
                        <p>NIP. 197510011993111002</p>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Note */}
                  <div className="text-[9px] text-center border-t border-black/10 pt-4 italic">
                    Dokumen ini telah ditandatangani secara elektronik menggunakan sertifikat elektronik yang diterbitkan oleh Balai Sertifikasi Elektronik (BSrE), BSSN
                  </div>
                  {/* HIGH CONTRAST CONTROL PANEL */}
                  <div className="fixed bottom-10 right-10 flex flex-col gap-4 print:hidden z-[60]">
                    <div className="p-8 bg-slate-950 text-white border-2 border-indigo-500/50 shadow-[0_20px_50px_rgba(0,0,0,0.6)] rounded-[2.5rem] w-[450px]">
                      <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
                          <h5 className="font-black uppercase tracking-[0.2em] text-xs">Family {isViewOnly ? 'Viewer' : 'Editor'} Pro</h5>
                        </div>
                        <span className="text-[10px] bg-white/10 px-3 py-1 rounded-full font-mono text-white/60">UID: {editId?.slice(-6)}</span>
                      </div>
                      
                      <div className="bg-white/5 rounded-2xl p-4 mb-8 border border-white/5">
                        <p className="text-xs text-white/40 uppercase font-bold tracking-widest mb-1">{isViewOnly ? 'Viewing' : 'Editing'} Member</p>
                        <p className="text-lg font-black text-indigo-300">{form.nama || "NO NAME"}</p>
                      </div>

                      <div className="flex gap-4">
                        <button 
                          onClick={() => setShowModal(false)}
                          className={`bg-rose-600 hover:bg-rose-500 text-white px-8 py-5 rounded-2xl font-black transition-all shadow-[0_10px_25px_rgba(225,29,72,0.3)] active:scale-95 flex items-center justify-center gap-2 group ${isViewOnly ? 'flex-1' : ''}`}
                        >
                          CANCEL
                        </button>
                        {!isViewOnly && (
                          <button 
                            onClick={handleSave} 
                            disabled={loading}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-5 rounded-2xl font-black flex-1 transition-all shadow-[0_10px_25px_rgba(99,102,241,0.3)] active:scale-95 disabled:opacity-30 flex items-center justify-center gap-2"
                          >
                            {loading ? "MEMPROSES..." : "SIMPAN"}
                          </button>
                        )}
                        <button 
                          onClick={() => window.print()} 
                          className={`bg-white text-slate-950 px-10 py-5 rounded-2xl font-black transition-all hover:bg-slate-200 shadow-xl flex items-center justify-center gap-2 group ${isViewOnly ? 'flex-1' : ''}`}
                          title="Cetak Kartu Keluarga"
                        >
                          CETAK
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </motion.div>
            ) : (
              // ADD MODE: STANDARD SCROLLABLE FORM
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-slate-900 border border-white/10 w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl">
                <div className="p-8 border-b border-white/10 flex justify-between items-center">
                  <div>
                    <h3 className="text-2xl font-black text-white">Registrasi Warga Baru</h3>
                    <p className="text-white/40 text-sm">Lengkapi formulir di bawah untuk mendaftarkan warga.</p>
                  </div>
                  <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-white/10 transition-colors text-white/40"><X className="w-6 h-6" /></button>
                </div>
                
                <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-10">
                  {/* KK Section */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-widest text-blue-400 flex items-center gap-2">
                        <div className="w-1 h-4 bg-blue-400 rounded-full" /> Informasi Kartu Keluarga
                      </h4>
                      {form.noKK && wargaList.some(w => w.kartuKeluarga?.noKK === form.noKK) && (
                        <div className="flex items-center gap-2 px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-[10px] font-bold animate-bounce">
                          <Users className="w-3 h-3" /> KELUARGA TERDETEKSI
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField label="Nomor KK" value={form.noKK} onChange={v => setForm({...form, noKK: v})} />
                      <FormField label="Nama Kepala Keluarga" value={form.namaKepalaKeluarga} onChange={v => setForm({...form, namaKepalaKeluarga: v})} />
                      <div className="md:col-span-2"><FormField label="Alamat Sesuai KK" value={form.alamatKK} onChange={v => setForm({...form, alamatKK: v})} /></div>
                      <FormField label="RT/RW" value={form.rtRw} onChange={v => setForm({...form, rtRw: v})} />
                      <FormField label="Kode Pos" value={form.kodePos} onChange={v => setForm({...form, kodePos: v})} />
                      <FormField label="Desa/Kelurahan" value={form.desaKelurahan} onChange={v => setForm({...form, desaKelurahan: v})} />
                      <FormField label="Kecamatan" value={form.kecamatan} onChange={v => setForm({...form, kecamatan: v})} />
                      <FormField label="Kabupaten/Kota" value={form.kabupatenKota} onChange={v => setForm({...form, kabupatenKota: v})} />
                      <FormField label="Provinsi" value={form.provinsi} onChange={v => setForm({...form, provinsi: v})} />
                    </div>
                  </div>

                  {/* Personal Section */}
                  <div className="space-y-6">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                      <div className="w-1 h-4 bg-indigo-400 rounded-full" /> Data Personal Warga
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <div className="md:col-span-2"><FormField label="Nama Lengkap" value={form.nama} onChange={v => setForm({...form, nama: v})} /></div>
                      <FormField label="NIK" value={form.nik} onChange={v => setForm({...form, nik: v})} />
                      <SelectField label="Jenis Kelamin" value={form.jenisKelamin} options={["Laki-laki", "Perempuan"]} onChange={v => setForm({...form, jenisKelamin: v})} />
                      <FormField label="Tempat Lahir" value={form.tempatLahir} onChange={v => setForm({...form, tempatLahir: v})} />
                      <FormField label="Tanggal Lahir" type="date" value={form.tanggalLahir} onChange={v => setForm({...form, tanggalLahir: v})} />
                      <SelectField label="Agama" value={form.agama} options={["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"]} onChange={v => setForm({...form, agama: v})} />
                      <SelectField label="Pendidikan" value={form.pendidikan} options={["SD", "SMP", "SMA/SMK", "D3", "S1", "S2", "S3", "Tidak Sekolah"]} onChange={v => setForm({...form, pendidikan: v})} />
                      <FormField label="Pekerjaan" value={form.pekerjaan} onChange={v => setForm({...form, pekerjaan: v})} />
                      <SelectField label="Golongan Darah" value={form.golonganDarah} options={["A", "B", "AB", "O", "TIDAK TAHU"]} onChange={v => setForm({...form, golonganDarah: v})} />
                      <SelectField label="Status Perkawinan" value={form.statusPerkawinan} options={["Belum Kawin", "Kawin", "Cerai Hidup", "Cerai Mati"]} onChange={v => setForm({...form, statusPerkawinan: v, ...(v === "Belum Kawin" ? { tanggalPerkawinan: "" } : {})})} />
                      <FormField label="Tanggal Perkawinan" type="date" value={form.tanggalPerkawinan} disabled={form.statusPerkawinan === "Belum Kawin"} onChange={v => setForm({...form, tanggalPerkawinan: v})} />
                      <SelectField label="Status Hubungan" value={form.statusHubungan} options={["Kepala Keluarga", "Istri", "Anak", "Mertua", "Orang Tua", "Cucu", "Famili Lain"]} onChange={v => setForm({...form, statusHubungan: v})} />
                      <SelectField label="Kewarganegaraan" value={form.kewarganegaraan} options={["WNI", "WNA"]} onChange={v => setForm({...form, kewarganegaraan: v})} />
                      <FormField label="Nama Ayah" value={form.ayah} onChange={v => setForm({...form, ayah: v})} />
                      <FormField label="Nama Ibu" value={form.ibu} onChange={v => setForm({...form, ibu: v})} />
                    </div>
                  </div>
                </div>

                <div className="p-8 bg-black/20 border-t border-white/10 flex flex-col gap-4">
                  {/* Validation Hint */}
                  {!isFormValid && (form.nama || form.nik || form.noKK) && (
                    <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 mb-2">
                      <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">Kolom yang belum lengkap:</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {(() => {
                          const requiredBaseFields = [
                            "noKK", "namaKepalaKeluarga", "alamatKK", "rtRw", "kodePos",
                            "desaKelurahan", "kecamatan", "kabupatenKota", "provinsi",
                            "nama", "nik", "jenisKelamin", "tempatLahir", "tanggalLahir",
                            "agama", "pendidikan", "pekerjaan", "golonganDarah",
                            "statusPerkawinan", "statusHubungan", "kewarganegaraan", "ayah", "ibu"
                          ];
                          const missing = requiredBaseFields.filter(f => !(form as any)[f] || String((form as any)[f]).trim() === "");
                          const cleanNik = form.nik.replace(/\s/g, "");
                          const nikErr = (cleanNik.length !== 16) ? "NIK (harus 16 digit)" : "";
                          const marriageErr = (form.statusPerkawinan !== "Belum Kawin" && (!form.tanggalPerkawinan || form.tanggalPerkawinan.trim() === "")) ? "Tanggal Perkawinan" : "";
                          
                          return [
                            ...missing.map(m => m.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())),
                            nikErr,
                            marriageErr
                          ].filter(Boolean).map((err, i) => (
                            <span key={i} className="text-[9px] text-rose-300/70 italic flex items-center gap-1">
                              • {err}
                            </span>
                          ));
                        })()}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <button onClick={() => setShowModal(false)} className="flex-1 py-4 rounded-2xl bg-white/5 text-white font-bold hover:bg-white/10 transition-all">Batal</button>
                    <button 
                      onClick={handleSave} 
                      disabled={loading || !isFormValid} 
                      className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black shadow-lg shadow-blue-500/20 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      {loading ? "Menyimpan..." : "Daftarkan Warga"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function KKInfo({ label, value, onChange, readOnly = false }: { label: string; value: string; onChange: (v: string) => void; readOnly?: boolean }) {
  return (
    <div className="grid grid-cols-[180px_20px_1fr] items-center">
      <span className="font-bold uppercase tracking-tight">{label}</span>
      <span>:</span>
      <input 
        className="bg-transparent border-none focus:ring-0 outline-none p-0 uppercase font-medium border-b border-black/5"
        value={value}
        readOnly={readOnly}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

function FormField({ label, value, onChange, type = "text", disabled = false }: { label: string; value: string; onChange: (v: string) => void; type?: string; disabled?: boolean }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</label>
      <input 
        type={type}
        disabled={disabled}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:bg-white/10 focus:border-indigo-500 outline-none transition-all disabled:opacity-30 disabled:cursor-not-allowed"
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</label>
      <select 
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:bg-white/10 focus:border-indigo-500 outline-none transition-all"
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        <option value="" className="bg-slate-900">Pilih {label}</option>
        {options.map(o => <option key={o} value={o} className="bg-slate-900">{o}</option>)}
      </select>
    </div>
  );
}
