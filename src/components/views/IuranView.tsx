"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Receipt, Plus, Search, Edit, Trash2, X, Check, AlertCircle,
  MessageCircle, Download, Filter, Users, CheckCircle2, Clock, Wallet
} from "lucide-react";
import ExcelJS from "exceljs";
import GlassCard from "@/components/ui/GlassCard";
import { useIdentity } from "@/lib/useIdentity";
import type { AppIdentity } from "@/lib/identity-types";

export interface IuranPembayaranRecord {
  id: string;
  iuranWargaId: string;
  tahun: number;
  bulan: number;
  nominal: number;
  tanggalBayar: string;
  catatan?: string | null;
}

export interface IuranWargaRecord {
  id: string;
  namaWarga: string;
  noHp: string;
  nominal: number;
  keterangan?: string | null;
  pembayaran: IuranPembayaranRecord[];
}

export interface WargaOption {
  id: string;
  nama: string;
  noHp?: string | null;
  alamat?: string;
}

type IdentityInfo = Partial<AppIdentity> & {
  rt_name: string;
  rw_name: string;
  wilayah_name: string;
};

const BULAN_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
const BULAN_FULL = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function formatWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export default function IuranView({
  initialIuran,
  wargaOptions,
  userRole,
  identity: initialIdentity,
}: {
  initialIuran: IuranWargaRecord[];
  wargaOptions: WargaOption[];
  userRole: string;
  identity: IdentityInfo;
}) {
  const identity = useIdentity(initialIdentity);
  const [iuranList, setIuranList] = useState<IuranWargaRecord[]>(initialIuran);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [search, setSearch] = useState("");
  const [onlyUnpaid, setOnlyUnpaid] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ namaWarga: "", noHp: "", nominal: "50000", keterangan: "" });
  const [selectedWargaOption, setSelectedWargaOption] = useState("");
  const [saving, setSaving] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const isAdmin = userRole === "admin";
  const canAddIuran = userRole === "admin" || userRole === "bendahara";
  const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

  const yearOptions = useMemo(() => {
    const years = new Set<number>([currentYear - 1, currentYear, currentYear + 1]);
    iuranList.forEach((item) => {
      item.pembayaran.forEach((p) => years.add(p.tahun));
    });
    return Array.from(years).sort((a, b) => a - b);
  }, [iuranList, currentYear]);

  const maxMonthToCheck = selectedYear < currentYear ? 12 : selectedYear === currentYear ? currentMonth : 0;

  const enrichedList = useMemo(() => {
    return iuranList.map((item) => {
      const paymentsInYear = item.pembayaran.filter((p) => p.tahun === selectedYear);
      const paidMonthMap = new Map<number, IuranPembayaranRecord>();
      paymentsInYear.forEach((p) => paidMonthMap.set(p.bulan, p));

      // Cari pembayaran terakhir lintas tahun (urut tahun desc, bulan desc)
      const sortedAll = [...item.pembayaran].sort((a, b) => {
        if (b.tahun !== a.tahun) return b.tahun - a.tahun;
        return b.bulan - a.bulan;
      });
      const lastPayment = sortedAll[0] || null;

      // Bulan yang belum dibayar sampai bulan berjalan pada tahun terpilih
      const unpaidMonthsInYear: number[] = [];
      for (let m = 1; m <= maxMonthToCheck; m++) {
        if (!paidMonthMap.has(m)) {
          unpaidMonthsInYear.push(m);
        }
      }

      // Hitung jumlah bulan menunggak berdasarkan data terakhir bayar
      let tunggakanBulan = 0;
      if (maxMonthToCheck > 0) {
        if (lastPayment) {
          const diff = (selectedYear * 12 + maxMonthToCheck) - (lastPayment.tahun * 12 + lastPayment.bulan);
          tunggakanBulan = diff > 0 ? diff : unpaidMonthsInYear.length;
        } else {
          tunggakanBulan = unpaidMonthsInYear.length;
        }
      }

      const isUnpaid = tunggakanBulan > 0 || unpaidMonthsInYear.length > 0;
      const totalCollectedInYear = paymentsInYear.reduce((s, p) => s + p.nominal, 0);

      return {
        ...item,
        paidMonthMap,
        lastPayment,
        unpaidMonthsInYear,
        tunggakanBulan,
        isUnpaid,
        totalCollectedInYear,
      };
    });
  }, [iuranList, selectedYear, maxMonthToCheck]);

  const filteredList = useMemo(() => {
    return enrichedList.filter((item) => {
      const q = search.toLowerCase();
      const matchSearch =
        item.namaWarga.toLowerCase().includes(q) ||
        item.noHp.toLowerCase().includes(q) ||
        (item.keterangan || "").toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (onlyUnpaid && !item.isUnpaid) return false;
      return true;
    });
  }, [enrichedList, search, onlyUnpaid]);

  const stats = useMemo(() => {
    const totalWarga = enrichedList.length;
    const paidCurrentMonth = enrichedList.filter((i) =>
      maxMonthToCheck > 0 ? i.paidMonthMap.has(maxMonthToCheck) : false
    ).length;
    const unpaidCount = enrichedList.filter((i) => i.isUnpaid).length;
    const totalTerkumpul = enrichedList.reduce((s, i) => s + i.totalCollectedInYear, 0);
    return { totalWarga, paidCurrentMonth, unpaidCount, totalTerkumpul };
  }, [enrichedList, maxMonthToCheck]);

  const openAdd = () => {
    setEditId(null);
    setSelectedWargaOption("");
    setForm({ namaWarga: "", noHp: "", nominal: "50000", keterangan: "" });
    setShowModal(true);
  };

  const openEdit = (item: IuranWargaRecord) => {
    setEditId(item.id);
    setSelectedWargaOption("");
    setForm({
      namaWarga: item.namaWarga,
      noHp: item.noHp,
      nominal: String(item.nominal),
      keterangan: item.keterangan || "",
    });
    setShowModal(true);
  };

  const handleSelectWarga = (wargaId: string) => {
    setSelectedWargaOption(wargaId);
    const found = wargaOptions.find((w) => w.id === wargaId);
    if (found) {
      setForm((prev) => ({
        ...prev,
        namaWarga: found.nama,
        noHp: found.noHp || prev.noHp,
        keterangan: found.alamat || prev.keterangan,
      }));
    }
  };

  const handleSave = async () => {
    if (!form.namaWarga.trim() || !form.nominal || Number(form.nominal) <= 0) {
      alert("Nama warga dan nominal iuran harus diisi dengan benar!");
      return;
    }
    setSaving(true);
    try {
      const url = editId ? `/api/iuran/${editId}` : "/api/iuran";
      const method = editId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaWarga: form.namaWarga.trim(),
          noHp: form.noHp.trim(),
          nominal: Number(form.nominal),
          keterangan: form.keterangan.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal menyimpan data iuran!");
        return;
      }
      const saved: IuranWargaRecord = await res.json();
      if (editId) {
        setIuranList((prev) => prev.map((x) => (x.id === editId ? saved : x)));
      } else {
        setIuranList((prev) => [...prev, saved].sort((a, b) => a.namaWarga.localeCompare(b.namaWarga)));
      }
      setShowModal(false);
    } catch {
      alert("Terjadi kesalahan saat menyimpan data!");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, nama: string) => {
    if (!confirm(`Yakin ingin menghapus "${nama}" dari daftar iuran warga?`)) return;
    try {
      const res = await fetch(`/api/iuran/${id}`, { method: "DELETE" });
      if (res.ok) {
        setIuranList((prev) => prev.filter((x) => x.id !== id));
      } else {
        alert("Gagal menghapus data!");
      }
    } catch {
      alert("Terjadi kesalahan!");
    }
  };

  const handleToggleMonth = async (item: IuranWargaRecord, bulan: number) => {
    if (!canAddIuran) return;
    const key = `${item.id}-${selectedYear}-${bulan}`;
    if (togglingKey === key) return;
    setTogglingKey(key);
    try {
      const res = await fetch("/api/iuran/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          iuranWargaId: item.id,
          tahun: selectedYear,
          bulan,
          nominal: item.nominal,
        }),
      });
      if (!res.ok) {
        alert("Gagal memperbarui status pembayaran!");
        return;
      }
      const data = await res.json();
      setIuranList((prev) =>
        prev.map((w) => {
          if (w.id !== item.id) return w;
          if (data.paid && data.payment) {
            return { ...w, pembayaran: [...w.pembayaran, data.payment] };
          } else {
            return {
              ...w,
              pembayaran: w.pembayaran.filter(
                (p) => !(p.tahun === selectedYear && p.bulan === bulan)
              ),
            };
          }
        })
      );
    } catch {
      alert("Terjadi kesalahan jaringan!");
    } finally {
      setTogglingKey(null);
    }
  };

  const buildWaUrl = (item: (typeof enrichedList)[number]) => {
    const waPhone = formatWaNumber(item.noHp);
    if (!waPhone) return "";

    const jumlahBulan = item.tunggakanBulan;
    const totalTagihan = jumlahBulan * item.nominal;
    const daftarBulan = item.unpaidMonthsInYear.map((m) => BULAN_FULL[m - 1]).join(", ");

    const lastPaidText = item.lastPayment
      ? `sejak pembayaran terakhir pada bulan *${BULAN_FULL[item.lastPayment.bulan - 1]} ${item.lastPayment.tahun}*`
      : `(belum terdapat riwayat pembayaran sebelumnya)`;

    const rtLabel = `${identity.rt_name} ${identity.rw_name}`.trim();
    const bulanInfo = daftarBulan ? ` (${daftarBulan} ${selectedYear})` : "";

    const message =
      `Assalamu'alaikum / Selamat Siang Bapak/Ibu *${item.namaWarga}*,\n\n` +
      `Kami dari Bendahara *${rtLabel}* menginformasikan bahwa iuran warga atas nama Bapak/Ibu tercatat *belum melakukan pembayaran selama ${jumlahBulan} bulan*${bulanInfo} ${lastPaidText}.\n\n` +
      `• Nominal Iuran: ${fmt(item.nominal)} / bulan\n` +
      `• Total Tagihan: *${fmt(totalTagihan)}*\n\n` +
      `Mohon kesediaannya untuk melakukan pembayaran. Terima kasih atas perhatian dan kerjasamanya. 🙏`;

    return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
  };

  const handleExportExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(`Iuran_${selectedYear}`, {
      views: [{ showGridLines: true }],
    });

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: "thin", color: { argb: "FFD1D5DB" } },
      bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
      left: { style: "thin", color: { argb: "FFD1D5DB" } },
      right: { style: "thin", color: { argb: "FFD1D5DB" } },
    };
    const rpFormat = '"Rp "#,##0;-"Rp "#,##0;"-"';

    ws.columns = [
      { width: 6 },
      { width: 26 },
      { width: 16 },
      { width: 16 },
      ...BULAN_SHORT.map(() => ({ width: 8 })),
      { width: 14 },
      { width: 18 },
      { width: 20 },
    ];

    ws.mergeCells("A1:O1");
    ws.getRow(1).height = 28;
    ws.getCell("A1").value = `LAPORAN REKAPITULASI IURAN WARGA ${selectedYear}`;
    ws.getCell("A1").font = { name: "Calibri", size: 18, bold: true, color: { argb: "FF1B5E3A" } };
    ws.getCell("A1").alignment = { vertical: "middle", horizontal: "left" };

    ws.getCell("P1").value = "Tahun:";
    ws.getCell("P1").font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF374151" } };
    ws.getCell("P1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
    ws.getCell("P1").border = thinBorder;
    ws.getCell("P1").alignment = { vertical: "middle", horizontal: "right" };

    ws.mergeCells("Q1:S1");
    ws.getCell("Q1").value = selectedYear;
    ws.getCell("Q1").font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF111827" } };
    ws.getCell("Q1").border = thinBorder;
    ws.getCell("Q1").alignment = { vertical: "middle", horizontal: "center" };

    ws.mergeCells("A2:S2");
    ws.getRow(2).height = 18;
    ws.getCell("A2").value = `${identity.rt_name} ${identity.rw_name} ${identity.wilayah_name} • ${identity.app_title}`;
    ws.getCell("A2").font = { name: "Calibri", size: 11, italic: true, color: { argb: "FF4B5563" } };

    ws.mergeCells("A4:S4");
    ws.getRow(4).height = 24;
    ws.getCell("A4").value = `DATA PEMBAYARAN IURAN BULANAN (${selectedYear})`;
    ws.getCell("A4").font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    ws.getCell("A4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E5631" } };
    ws.getCell("A4").alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const headers = [
      "NO",
      "NAMA WARGA",
      "NO. HP",
      "NOMINAL/BLN",
      ...BULAN_SHORT.map((b) => b.toUpperCase()),
      "TUNGGAKAN",
      "TERAKHIR BAYAR",
      "TOTAL TERKUMPUL",
    ];

    const headerRow = ws.getRow(5);
    headerRow.height = 22;
    headers.forEach((h, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = h;
      cell.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: "FF1F2937" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2EFE6" } };
      cell.border = thinBorder;
      cell.alignment = { vertical: "middle", horizontal: idx === 1 ? "left" : "center" };
    });

    let grandTotalCollected = 0;
    filteredList.forEach((item, idx) => {
      const rNum = 6 + idx;
      const row = ws.getRow(rNum);
      row.height = 20;
      grandTotalCollected += item.totalCollectedInYear;
      const vals: (string | number)[] = [
        idx + 1,
        item.namaWarga,
        item.noHp || "-",
        item.nominal,
        ...BULAN_SHORT.map((_, i) => (item.paidMonthMap.has(i + 1) ? "LUNAS" : "-")),
        item.tunggakanBulan,
        item.lastPayment ? `${BULAN_FULL[item.lastPayment.bulan - 1]} ${item.lastPayment.tahun}` : "Belum Pernah",
        item.totalCollectedInYear,
      ];

      vals.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.border = thinBorder;
        cell.font = {
          name: "Calibri",
          size: 9.5,
          bold: cIdx === 18,
          color: {
            argb:
              v === "LUNAS"
                ? "FF047857"
                : cIdx === 16 && Number(v) > 0
                ? "FFDC2626"
                : "FF1F2937",
          },
        };
        if (cIdx === 3 || cIdx === 18) cell.numFmt = rpFormat;
        cell.alignment = {
          vertical: "middle",
          horizontal: cIdx === 1 || cIdx === 2 ? "left" : cIdx === 3 || cIdx === 18 ? "right" : "center",
        };
      });
    });

    const totalRowNum = 6 + filteredList.length;
    ws.mergeCells(`A${totalRowNum}:Q${totalRowNum}`);
    ws.getRow(totalRowNum).height = 24;
    for (let c = 1; c <= 19; c++) {
      const cell = ws.getRow(totalRowNum).getCell(c);
      cell.border = {
        top: { style: "medium", color: { argb: "FF1E5631" } },
        bottom: { style: "double", color: { argb: "FF1E5631" } },
        left: { style: "thin", color: { argb: "FFD1D5DB" } },
        right: { style: "thin", color: { argb: "FFD1D5DB" } },
      };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF9E7" } };
    }
    ws.getCell(`A${totalRowNum}`).value = "TOTAL IURAN TERKUMPUL";
    ws.getCell(`A${totalRowNum}`).font = { name: "Calibri", size: 10.5, bold: true, color: { argb: "FF111827" } };
    ws.getCell(`A${totalRowNum}`).alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    ws.getCell(`R${totalRowNum}`).value = `${filteredList.length} Warga`;
    ws.getCell(`R${totalRowNum}`).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF374151" } };
    ws.getCell(`R${totalRowNum}`).alignment = { vertical: "middle", horizontal: "center" };

    ws.getCell(`S${totalRowNum}`).value = grandTotalCollected;
    ws.getCell(`S${totalRowNum}`).numFmt = rpFormat;
    ws.getCell(`S${totalRowNum}`).font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF1B5E3A" } };
    ws.getCell(`S${totalRowNum}`).alignment = { vertical: "middle", horizontal: "right" };

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rekap_Iuran_Warga_${selectedYear}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!mounted) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Receipt className="w-7 h-7 text-emerald-400" /> Iuran Warga
          </h1>
          <p className="text-white/60 text-sm">
            Pencatatan iuran bulanan warga {identity.rt_name} {identity.rw_name} & pengingat WhatsApp otomatis
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportExcel}
            className="glass-btn px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-white/20"
          >
            <Download className="w-4 h-4" /> Export Excel
          </button>
          {canAddIuran && (
            <button
              onClick={openAdd}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Warga Iuran
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="bg-blue-500/10 border-blue-500/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-xs">Total Wajib Iuran</p>
              <p className="text-2xl font-bold mt-1">{stats.totalWarga} Warga</p>
            </div>
            <Users className="w-8 h-8 text-blue-400 opacity-70" />
          </div>
        </GlassCard>

        <GlassCard className="bg-emerald-500/10 border-emerald-500/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-xs">
                Lunas ({maxMonthToCheck > 0 ? BULAN_FULL[maxMonthToCheck - 1] : selectedYear})
              </p>
              <p className="text-2xl font-bold text-emerald-300 mt-1">{stats.paidCurrentMonth} Warga</p>
            </div>
            <CheckCircle2 className="w-8 h-8 text-emerald-400 opacity-70" />
          </div>
        </GlassCard>

        <GlassCard className="bg-amber-500/10 border-amber-500/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-xs">Belum Bayar / Menunggak</p>
              <p className="text-2xl font-bold text-amber-300 mt-1">{stats.unpaidCount} Warga</p>
            </div>
            <Clock className="w-8 h-8 text-amber-400 opacity-70" />
          </div>
        </GlassCard>

        <GlassCard className="bg-purple-500/10 border-purple-500/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-xs">Terkumpul ({selectedYear})</p>
              <p className="text-2xl font-bold text-purple-300 mt-1">{fmt(stats.totalTerkumpul)}</p>
            </div>
            <Wallet className="w-8 h-8 text-purple-400 opacity-70" />
          </div>
        </GlassCard>
      </div>

      {/* Toolbar: Year, Search, and Filter Unpaid Button */}
      <GlassCard className="p-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="glass-input px-4 py-2.5 text-sm font-semibold rounded-xl sm:w-32 bg-slate-900/70"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y} className="bg-slate-900">
                  Tahun {y}
                </option>
              ))}
            </select>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama warga atau no. HP..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="glass-input w-full pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            onClick={() => setOnlyUnpaid((prev) => !prev)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer border ${
              onlyUnpaid
                ? "bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20"
                : "bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30"
            }`}
          >
            <Filter className="w-4 h-4" />
            {onlyUnpaid
              ? `Menampilkan Belum Bayar (${stats.unpaidCount})`
              : `Cari Warga Belum Bayar (${stats.unpaidCount})`}
          </button>
        </div>

        {canAddIuran && (
          <p className="text-xs text-white/50 mt-3">
            💡 Tips: Klik langsung pada kotak bulan (Jan–Des) untuk menandai <strong>Lunas (✓)</strong> atau membatalkan pembayaran.
          </p>
        )}
      </GlassCard>

      {/* Main Matrix Table */}
      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1050px]">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-white/70 text-xs uppercase tracking-wider">
                <th className="py-3.5 px-4 w-10">No</th>
                <th className="py-3.5 px-4 min-w-[180px]">Nama Warga & No. HP</th>
                <th className="py-3.5 px-3 text-right min-w-[110px]">Nominal/Bln</th>
                {BULAN_SHORT.map((b, idx) => {
                  const isCurrent = selectedYear === currentYear && idx + 1 === currentMonth;
                  return (
                    <th
                      key={b}
                      className={`py-3.5 px-1.5 text-center w-11 ${
                        isCurrent ? "text-emerald-300 bg-emerald-500/10 font-bold" : ""
                      }`}
                    >
                      {b}
                    </th>
                  );
                })}
                <th className="py-3.5 px-4 min-w-[200px]">Status & Pengingat WA</th>
                {isAdmin && <th className="py-3.5 px-3 text-right w-20">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 17 : 16} className="py-12 text-center text-white/40">
                    {onlyUnpaid
                      ? "Hebat! Tidak ada warga yang menunggak iuran."
                      : "Belum ada data warga iuran. Klik '+ Tambah Warga Iuran' untuk memulai."}
                  </td>
                </tr>
              ) : (
                filteredList.map((item, idx) => {
                  const waUrl = item.isUnpaid ? buildWaUrl(item) : "";
                  return (
                    <tr key={item.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 text-white/50">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-white">{item.namaWarga}</p>
                        <p className="text-xs text-white/50">{item.noHp || "No. HP belum diisi"}</p>
                        {item.keterangan && (
                          <p className="text-[11px] text-white/40 truncate max-w-[180px]">{item.keterangan}</p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-blue-300 font-semibold">
                        {fmt(item.nominal)}
                      </td>
                      {BULAN_SHORT.map((b, mIdx) => {
                        const bulan = mIdx + 1;
                        const isPaid = item.paidMonthMap.has(bulan);
                        const isPastOrCurrent = bulan <= maxMonthToCheck;
                        const isBusy = togglingKey === `${item.id}-${selectedYear}-${bulan}`;

                        return (
                          <td
                            key={b}
                            className={`py-2 px-1 text-center ${
                              selectedYear === currentYear && bulan === currentMonth ? "bg-emerald-500/5" : ""
                            }`}
                          >
                            <button
                              type="button"
                              disabled={!canAddIuran || isBusy}
                              onClick={() => handleToggleMonth(item, bulan)}
                              title={
                                isPaid
                                  ? `Lunas (${BULAN_FULL[mIdx]} ${selectedYear})`
                                  : isPastOrCurrent
                                  ? `Belum bayar (${BULAN_FULL[mIdx]} ${selectedYear})`
                                  : `Belum jatuh tempo (${BULAN_FULL[mIdx]} ${selectedYear})`
                              }
                              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-all text-xs font-bold ${
                                canAddIuran ? "cursor-pointer hover:scale-110" : "cursor-default"
                              } ${
                                isBusy
                                  ? "opacity-40 animate-pulse bg-white/10"
                                  : isPaid
                                  ? "bg-emerald-500/25 text-emerald-300 border border-emerald-500/50 shadow-sm"
                                  : isPastOrCurrent
                                  ? "bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25"
                                  : "bg-white/5 text-white/25 border border-white/10 hover:bg-white/10"
                              }`}
                            >
                              {isPaid ? <Check className="w-4 h-4" /> : isPastOrCurrent ? "×" : "–"}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 px-4">
                        {item.isUnpaid ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Belum bayar {item.tunggakanBulan} bulan</span>
                            </div>
                            <p className="text-[11px] text-white/45">
                              {item.lastPayment
                                ? `Terakhir: ${BULAN_SHORT[item.lastPayment.bulan - 1]} ${item.lastPayment.tahun}`
                                : "Belum pernah bayar"}
                            </p>
                            {waUrl ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-green-600 hover:bg-green-500 text-white text-xs font-semibold shadow transition-all"
                              >
                                <MessageCircle className="w-3.5 h-3.5" /> Kirim Pesan WA
                              </a>
                            ) : (
                              <span className="inline-block text-[11px] text-red-300/70 italic">
                                Isi No. HP untuk kirim WA
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>
                              {maxMonthToCheck > 0
                                ? `Lunas s/d ${BULAN_SHORT[maxMonthToCheck - 1]}`
                                : "Tertib"}
                            </span>
                          </div>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => openEdit(item)}
                              className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-blue-300 cursor-pointer"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id, item.namaWarga)}
                              className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-red-300 cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Modal Add / Edit Warga Iuran */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4"
            >
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <h2 className="text-lg font-bold">
                  {editId ? "Edit Data Warga Iuran" : "Tambah Warga Iuran"}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-sm">
                {!editId && wargaOptions.length > 0 && (
                  <div>
                    <label className="block text-white/70 mb-1 text-xs">
                      Pilih Cepat dari Data Warga (Opsional)
                    </label>
                    <select
                      value={selectedWargaOption}
                      onChange={(e) => handleSelectWarga(e.target.value)}
                      className="glass-input w-full px-3 py-2.5 bg-slate-900/70"
                    >
                      <option value="" className="bg-slate-900">
                        -- Ketik manual atau pilih warga --
                      </option>
                      {wargaOptions.map((w) => (
                        <option key={w.id} value={w.id} className="bg-slate-900">
                          {w.nama} {w.noHp ? `(${w.noHp})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-white/70 mb-1 text-xs">Nama Warga *</label>
                  <input
                    type="text"
                    placeholder="Contoh: Bpk. Ahmad"
                    value={form.namaWarga}
                    onChange={(e) => setForm({ ...form, namaWarga: e.target.value })}
                    className="glass-input w-full px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block text-white/70 mb-1 text-xs">Nominal Iuran / Bulan (Rp) *</label>
                  <input
                    type="number"
                    placeholder="50000"
                    value={form.nominal}
                    onChange={(e) => setForm({ ...form, nominal: e.target.value })}
                    className="glass-input w-full px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block text-white/70 mb-1 text-xs">No. HP / WhatsApp *</label>
                  <input
                    type="text"
                    placeholder="Contoh: 081234567890"
                    value={form.noHp}
                    onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                    className="glass-input w-full px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block text-white/70 mb-1 text-xs">Catatan / Blok Rumah (Opsional)</label>
                  <input
                    type="text"
                    placeholder="Contoh: Blok A No. 12"
                    value={form.keterangan}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    className="glass-input w-full px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-sm font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
