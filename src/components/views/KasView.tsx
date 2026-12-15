"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, Plus, TrendingUp, TrendingDown, X, Search, Edit, Trash2, Download, Camera, Receipt, Eye } from "lucide-react";
import ExcelJS from "exceljs";
import GlassCard from "@/components/ui/GlassCard";
import ScanStrukModal from "@/components/kas/ScanStrukModal";
import { useIdentity } from "@/lib/useIdentity";

interface KasRecord {
  id: string;
  tanggal: string;
  keterangan: string;
  tipe: string;
  jumlah: number;
  buktiFoto?: string | null;
}
const emptyForm = { tanggal: new Date().toISOString().split("T")[0], keterangan: "", tipe: "pemasukan", jumlah: "" };

export default function KasView({ initialKas, userRole }: { initialKas: KasRecord[]; userRole: string }) {
  const identity = useIdentity();
  const [kasList, setKasList] = useState<KasRecord[]>(initialKas);
  const [showModal, setShowModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [previewNota, setPreviewNota] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const isAdmin = userRole === "admin";
  const canAddKas = userRole === "admin" || userRole === "bendahara";

  const totalPemasukan = kasList.filter(k => k.tipe === "pemasukan").reduce((s, k) => s + k.jumlah, 0);
  const totalPengeluaran = kasList.filter(k => k.tipe === "pengeluaran").reduce((s, k) => s + k.jumlah, 0);
  const saldo = totalPemasukan - totalPengeluaran;

  const fmt = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (k: KasRecord) => {
    setEditId(k.id);
    setForm({
      tanggal: k.tanggal.split("T")[0],
      keterangan: k.keterangan,
      tipe: k.tipe,
      jumlah: String(k.jumlah)
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.tanggal || !form.jumlah) {
      alert("Semua field harus diisi!");
      return;
    }
    const date = new Date(form.tanggal);
    if (isNaN(date.getTime())) {
      alert("Format tanggal tidak valid!");
      return;
    }

    setLoading(true);
    try {
      if (editId) {
        const res = await fetch(`/api/kas/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, tanggal: date.toISOString(), jumlah: parseFloat(form.jumlah) })
        });
        const updated = await res.json();
        setKasList(kasList.map(k => k.id === editId ? updated : k));
      } else {
        const res = await fetch("/api/kas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, tanggal: date.toISOString(), jumlah: parseFloat(form.jumlah) })
        });
        const created = await res.json();
        setKasList([created, ...kasList]);
      }
      setShowModal(false);
      setForm(emptyForm);
    } catch (e) {
      console.error(e);
      alert("Gagal menyimpan transaksi");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus transaksi ini?")) return;
    try {
      await fetch(`/api/kas/${id}`, { method: "DELETE" });
      setKasList(kasList.filter(k => k.id !== id));
    } catch (e) {
      console.error(e);
      alert("Gagal menghapus transaksi");
    }
  };

  const handleExportExcel = async () => {
    // Menentukan teks periode bulan
    let monthStr = new Date().toLocaleString("id-ID", { month: "long", year: "numeric" }).toUpperCase();
    if (kasList.length > 0) {
      const dates = kasList.map((k) => new Date(k.tanggal)).filter((d) => !isNaN(d.getTime()));
      if (dates.length > 0) {
        dates.sort((a, b) => a.getTime() - b.getTime());
        const startMonth = dates[0].toLocaleString("id-ID", { month: "long", year: "numeric" }).toUpperCase();
        const endMonth = dates[dates.length - 1].toLocaleString("id-ID", { month: "long", year: "numeric" }).toUpperCase();
        monthStr = startMonth === endMonth ? startMonth : `${startMonth} - ${endMonth}`;
      }
    }

    const sortedKas = [...kasList].sort((a, b) => {
      const da = new Date(a.tanggal).getTime();
      const db = new Date(b.tanggal).getTime();
      return (isNaN(da) ? 0 : da) - (isNaN(db) ? 0 : db);
    });

    const pemasukanList = sortedKas.filter((k) => k.tipe === "pemasukan");
    const pengeluaranList = sortedKas.filter((k) => k.tipe === "pengeluaran");
    const totalMasuk = pemasukanList.reduce((s, k) => s + (Number(k.jumlah) || 0), 0);
    const totalKeluar = pengeluaranList.reduce((s, k) => s + (Number(k.jumlah) || 0), 0);
    const saldoAkhir = totalMasuk - totalKeluar;

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Laporan Kas RT", {
      views: [{ showGridLines: true }],
    });

    ws.columns = [
      { key: "colA", width: 8 },
      { key: "colB", width: 16 },
      { key: "colC", width: 42 },
      { key: "colD", width: 20 },
      { key: "colE", width: 20 },
      { key: "colF", width: 22 },
    ];

    const rpFormat = '"Rp "#,##0;-"Rp "#,##0;"-"';
    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: "thin", color: { argb: "FFD1D5DB" } },
      bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
      left: { style: "thin", color: { argb: "FFD1D5DB" } },
      right: { style: "thin", color: { argb: "FFD1D5DB" } },
    };

    const styleSectionBanner = (rowNum: number, title: string, bgArgb: string) => {
      ws.mergeCells(`A${rowNum}:F${rowNum}`);
      const row = ws.getRow(rowNum);
      row.height = 24;
      const cell = ws.getCell(`A${rowNum}`);
      cell.value = title;
      cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgArgb } };
      cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    };

    const styleSubHeader = (rowNum: number, labels: string[], bgArgb: string) => {
      const row = ws.getRow(rowNum);
      row.height = 22;
      labels.forEach((lbl, idx) => {
        const cell = row.getCell(idx + 1);
        cell.value = lbl;
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1F2937" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgArgb } };
        cell.border = thinBorder;
        cell.alignment = {
          vertical: "middle",
          horizontal: idx >= 3 ? "right" : idx === 0 ? "center" : "left",
          indent: idx === 0 || idx >= 3 ? 0 : 1,
        };
      });
    };

    // --- 1. TITLE HEADER ---
    ws.mergeCells("A1:D1");
    ws.getRow(1).height = 30;
    const titleCell = ws.getCell("A1");
    titleCell.value = "LAPORAN KEUANGAN KAS RT";
    titleCell.font = { name: "Calibri", size: 20, bold: true, color: { argb: "FF1B5E3A" } };
    titleCell.alignment = { vertical: "middle", horizontal: "left" };

    ws.getCell("E1").value = "Periode / Bulan:";
    ws.getCell("E1").font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF374151" } };
    ws.getCell("E1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
    ws.getCell("E1").border = thinBorder;
    ws.getCell("E1").alignment = { vertical: "middle", horizontal: "right" };

    ws.getCell("F1").value = monthStr;
    ws.getCell("F1").font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF111827" } };
    ws.getCell("F1").border = thinBorder;
    ws.getCell("F1").alignment = { vertical: "middle", horizontal: "center" };

    ws.mergeCells("A2:D2");
    ws.getRow(2).height = 18;
    const subCell = ws.getCell("A2");
    subCell.value = `Transparansi Keuangan ${identity.rt_name} ${identity.rw_name} • ${identity.app_title}`;
    subCell.font = { name: "Calibri", size: 11, italic: true, color: { argb: "FF4B5563" } };
    subCell.alignment = { vertical: "middle", horizontal: "left" };

    ws.getRow(3).height = 10;

    // --- 2. SUMMARY BLOCK (BUDGET SUMMARY STYLE) ---
    ws.mergeCells("A4:B4");
    ws.getRow(4).height = 22;
    ws.getCell("A4").value = "RINGKASAN KAS RT";
    ws.getCell("A4").font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    ws.getCell("A4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E5631" } };
    ws.getCell("A4").alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.getCell("C4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E5631" } };

    ws.mergeCells("D4:E4");
    ws.getCell("D4").value = "STATISTIK TRANSAKSI";
    ws.getCell("D4").font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    ws.getCell("D4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1B5E7A" } };
    ws.getCell("D4").alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.getCell("F4").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1B5E7A" } };

    const summaryRows = [
      {
        label: "Total Pemasukan",
        val: totalMasuk,
        color: "FF1D4ED8",
        statLabel: "Jumlah Transaksi Masuk",
        statVal: `${pemasukanList.length} Transaksi`,
      },
      {
        label: "Total Pengeluaran",
        val: totalKeluar,
        color: "FFDC2626",
        statLabel: "Jumlah Transaksi Keluar",
        statVal: `${pengeluaranList.length} Transaksi`,
      },
      {
        label: "Saldo Akhir Kas",
        val: saldoAkhir,
        color: saldoAkhir >= 0 ? "FF047857" : "FFDC2626",
        statLabel: "Total Catatan Transaksi",
        statVal: `${sortedKas.length} Transaksi`,
      },
    ];

    summaryRows.forEach((sr, i) => {
      const r = 5 + i;
      ws.getRow(r).height = 20;
      ws.mergeCells(`A${r}:B${r}`);
      ws.getCell(`A${r}`).value = sr.label;
      ws.getCell(`A${r}`).font = { name: "Calibri", size: 10, bold: i === 2, color: { argb: "FF111827" } };
      ws.getCell(`A${r}`).border = thinBorder;
      ws.getCell(`A${r}`).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      ws.getCell(`B${r}`).border = thinBorder;

      ws.getCell(`C${r}`).value = sr.val;
      ws.getCell(`C${r}`).numFmt = rpFormat;
      ws.getCell(`C${r}`).font = { name: "Calibri", size: 10, bold: true, color: { argb: sr.color } };
      ws.getCell(`C${r}`).border = thinBorder;
      ws.getCell(`C${r}`).alignment = { vertical: "middle", horizontal: "right" };

      ws.mergeCells(`D${r}:E${r}`);
      ws.getCell(`D${r}`).value = sr.statLabel;
      ws.getCell(`D${r}`).font = { name: "Calibri", size: 10, color: { argb: "FF374151" } };
      ws.getCell(`D${r}`).border = thinBorder;
      ws.getCell(`D${r}`).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      ws.getCell(`E${r}`).border = thinBorder;

      ws.getCell(`F${r}`).value = sr.statVal;
      ws.getCell(`F${r}`).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1F2937" } };
      ws.getCell(`F${r}`).border = thinBorder;
      ws.getCell(`F${r}`).alignment = { vertical: "middle", horizontal: "right" };
    });

    let curRow = 9;

    // --- 3. SECTION PEMASUKAN (INCOME GREEN) ---
    styleSectionBanner(curRow++, "PEMASUKAN (INCOME)", "FF1E5631");
    styleSubHeader(curRow++, ["NO", "TANGGAL", "URAIAN PEMASUKAN", "NOMINAL", "TIPE", "STATUS"], "FFE2EFE6");

    if (pemasukanList.length === 0) {
      ws.mergeCells(`A${curRow}:F${curRow}`);
      ws.getCell(`A${curRow}`).value = "Belum ada catatan pemasukan pada periode ini.";
      ws.getCell(`A${curRow}`).font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF6B7280" } };
      ws.getCell(`A${curRow}`).alignment = { vertical: "middle", horizontal: "center" };
      ws.getCell(`A${curRow}`).border = thinBorder;
      curRow++;
    } else {
      pemasukanList.forEach((k, idx) => {
        const d = new Date(k.tanggal);
        const tgl = isNaN(d.getTime()) ? k.tanggal : d.toLocaleDateString("id-ID");
        const row = ws.getRow(curRow);
        row.height = 20;
        const vals = [idx + 1, tgl, k.keterangan.toUpperCase(), Number(k.jumlah) || 0, "Pemasukan", k.buktiFoto ? "Ada Nota" : "Tercatat"];
        vals.forEach((v, cIdx) => {
          const cell = row.getCell(cIdx + 1);
          cell.value = v;
          cell.border = thinBorder;
          cell.font = {
            name: "Calibri",
            size: 10,
            bold: cIdx === 3,
            color: { argb: cIdx === 3 ? "FF047857" : "FF1F2937" },
          };
          if (cIdx === 3) cell.numFmt = rpFormat;
          cell.alignment = {
            vertical: "middle",
            horizontal: cIdx === 3 ? "right" : cIdx === 0 || cIdx >= 4 ? "center" : "left",
            indent: cIdx === 1 || cIdx === 2 ? 1 : 0,
          };
        });
        curRow++;
      });
    }

    // Total Pemasukan Row
    ws.mergeCells(`A${curRow}:C${curRow}`);
    ws.getRow(curRow).height = 22;
    ws.getCell(`A${curRow}`).value = "TOTAL PEMASUKAN";
    ws.getCell(`A${curRow}`).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF111827" } };
    ws.getCell(`A${curRow}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
    ws.getCell(`A${curRow}`).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ["A", "B", "C", "D", "E", "F"].forEach((col) => {
      ws.getCell(`${col}${curRow}`).border = thinBorder;
      ws.getCell(`${col}${curRow}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
    });
    ws.getCell(`D${curRow}`).value = totalMasuk;
    ws.getCell(`D${curRow}`).numFmt = rpFormat;
    ws.getCell(`D${curRow}`).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1E5631" } };
    ws.getCell(`D${curRow}`).alignment = { vertical: "middle", horizontal: "right" };
    curRow += 2;

    // --- 4. SECTION PENGELUARAN (EXPENSES STEEL BLUE) ---
    styleSectionBanner(curRow++, "PENGELUARAN (EXPENSES)", "FF1B5E7A");
    styleSubHeader(curRow++, ["NO", "TANGGAL", "URAIAN PENGELUARAN", "NOMINAL", "TIPE", "STATUS"], "FFDCEBF2");

    if (pengeluaranList.length === 0) {
      ws.mergeCells(`A${curRow}:F${curRow}`);
      ws.getCell(`A${curRow}`).value = "Belum ada catatan pengeluaran pada periode ini.";
      ws.getCell(`A${curRow}`).font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF6B7280" } };
      ws.getCell(`A${curRow}`).alignment = { vertical: "middle", horizontal: "center" };
      ws.getCell(`A${curRow}`).border = thinBorder;
      curRow++;
    } else {
      pengeluaranList.forEach((k, idx) => {
        const d = new Date(k.tanggal);
        const tgl = isNaN(d.getTime()) ? k.tanggal : d.toLocaleDateString("id-ID");
        const row = ws.getRow(curRow);
        row.height = 20;
        const vals = [idx + 1, tgl, k.keterangan.toUpperCase(), Number(k.jumlah) || 0, "Pengeluaran", k.buktiFoto ? "Ada Nota" : "Tercatat"];
        vals.forEach((v, cIdx) => {
          const cell = row.getCell(cIdx + 1);
          cell.value = v;
          cell.border = thinBorder;
          cell.font = {
            name: "Calibri",
            size: 10,
            bold: cIdx === 3,
            color: { argb: cIdx === 3 ? "FFDC2626" : "FF1F2937" },
          };
          if (cIdx === 3) cell.numFmt = rpFormat;
          cell.alignment = {
            vertical: "middle",
            horizontal: cIdx === 3 ? "right" : cIdx === 0 || cIdx >= 4 ? "center" : "left",
            indent: cIdx === 1 || cIdx === 2 ? 1 : 0,
          };
        });
        curRow++;
      });
    }

    // Total Pengeluaran Row
    ws.mergeCells(`A${curRow}:C${curRow}`);
    ws.getRow(curRow).height = 22;
    ws.getCell(`A${curRow}`).value = "TOTAL PENGELUARAN";
    ws.getCell(`A${curRow}`).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF111827" } };
    ws.getCell(`A${curRow}`).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ["A", "B", "C", "D", "E", "F"].forEach((col) => {
      ws.getCell(`${col}${curRow}`).border = thinBorder;
      ws.getCell(`${col}${curRow}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
    });
    ws.getCell(`D${curRow}`).value = totalKeluar;
    ws.getCell(`D${curRow}`).numFmt = rpFormat;
    ws.getCell(`D${curRow}`).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1B5E7A" } };
    ws.getCell(`D${curRow}`).alignment = { vertical: "middle", horizontal: "right" };
    curRow += 2;

    // --- 5. REKAPITULASI MUTASI & SALDO AKHIR (AMBER GOLD BANNER, SALDO AKHIR SEJAJAR TOTAL) ---
    styleSectionBanner(curRow++, "REKAPITULASI MUTASI KAS & SALDO AKHIR", "FF8C6214");
    styleSubHeader(curRow++, ["NO", "TANGGAL", "URAIAN TRANSAKSI", "PEMASUKAN", "PENGELUARAN", "SALDO"], "FFFCF3CF");

    let currentSaldo = 0;
    sortedKas.forEach((k, index) => {
      const d = new Date(k.tanggal);
      const tanggalFormat = isNaN(d.getTime()) ? k.tanggal : d.toLocaleDateString("id-ID");
      const isPemasukan = k.tipe === "pemasukan";
      const pemasukan = isPemasukan ? Number(k.jumlah) || 0 : 0;
      const pengeluaran = !isPemasukan ? Number(k.jumlah) || 0 : 0;
      currentSaldo += pemasukan - pengeluaran;

      const row = ws.getRow(curRow);
      row.height = 20;
      const rowValues = [
        index + 1,
        tanggalFormat,
        k.keterangan.toUpperCase(),
        pemasukan > 0 ? pemasukan : null,
        pengeluaran > 0 ? pengeluaran : null,
        currentSaldo,
      ];

      rowValues.forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.border = thinBorder;
        if (cIdx >= 3) cell.numFmt = rpFormat;
        cell.font = {
          name: "Calibri",
          size: 10,
          bold: cIdx === 5,
          color: {
            argb:
              cIdx === 3
                ? "FF047857"
                : cIdx === 4
                ? "FFDC2626"
                : cIdx === 5
                ? currentSaldo >= 0
                  ? "FF1E5631"
                  : "FFDC2626"
                : "FF1F2937",
          },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: cIdx >= 3 ? "right" : cIdx === 0 ? "center" : "left",
          indent: cIdx === 1 || cIdx === 2 ? 1 : 0,
        };
      });
      curRow++;
    });

    // TOTAL ROW: Saldo Akhir placed directly inline on the TOTAL row (Column F)
    ws.mergeCells(`A${curRow}:C${curRow}`);
    ws.getRow(curRow).height = 24;
    ["A", "B", "C", "D", "E", "F"].forEach((col) => {
      ws.getCell(`${col}${curRow}`).border = {
        top: { style: "medium", color: { argb: "FF8C6214" } },
        bottom: { style: "double", color: { argb: "FF8C6214" } },
        left: { style: "thin", color: { argb: "FFD1D5DB" } },
        right: { style: "thin", color: { argb: "FFD1D5DB" } },
      };
      ws.getCell(`${col}${curRow}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF9E7" } };
    });

    const totalLabelCell = ws.getCell(`A${curRow}`);
    totalLabelCell.value = "TOTAL & SALDO AKHIR";
    totalLabelCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF111827" } };
    totalLabelCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const totalInCell = ws.getCell(`D${curRow}`);
    totalInCell.value = totalMasuk;
    totalInCell.numFmt = rpFormat;
    totalInCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF047857" } };
    totalInCell.alignment = { vertical: "middle", horizontal: "right" };

    const totalOutCell = ws.getCell(`E${curRow}`);
    totalOutCell.value = totalKeluar;
    totalOutCell.numFmt = rpFormat;
    totalOutCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFDC2626" } };
    totalOutCell.alignment = { vertical: "middle", horizontal: "right" };

    const finalSaldoCell = ws.getCell(`F${curRow}`);
    finalSaldoCell.value = currentSaldo;
    finalSaldoCell.numFmt = rpFormat;
    finalSaldoCell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: currentSaldo >= 0 ? "FF1B5E3A" : "FFDC2626" },
    };
    finalSaldoCell.alignment = { vertical: "middle", horizontal: "right" };

    curRow += 2;

    // --- 6. FOOTER NOTE BOX ---
    ws.mergeCells(`A${curRow}:F${curRow}`);
    ws.getRow(curRow).height = 24;
    const noteCell = ws.getCell(`A${curRow}`);
    noteCell.value = `Catatan: Laporan dibuat otomatis melalui ${identity.app_title} pada ${new Date().toLocaleDateString("id-ID", {
      dateStyle: "long",
    })}. Saldo akhir sebesar Rp ${currentSaldo.toLocaleString("id-ID")} sejajar pada baris TOTAL.`;
    noteCell.font = { name: "Calibri", size: 9.5, italic: true, color: { argb: "FF374151" } };
    noteCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4F9F4" } };
    noteCell.border = thinBorder;
    noteCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan_Kas_RT_${new Date().toISOString().split("T")[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredKas = kasList.filter(k => 
    k.keterangan.toLowerCase().includes(search.toLowerCase()) ||
    k.tipe.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><Wallet className="w-6 h-6 text-green-400" /> Kas RT</h2>
          <p className="text-white/60 text-sm mt-1">{kasList.length} transaksi tercatat</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button onClick={handleExportExcel} className="flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold text-white transition-all bg-white/10 hover:bg-white/20 border border-white/20">
            <Download className="w-4 h-4" /> Export Excel
          </button>
          {canAddKas && (
            <>
              <button
                onClick={() => setShowScanModal(true)}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm sm:text-base font-extrabold text-white transition-all shadow-lg shadow-violet-600/30 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-95"
              >
                <Camera className="w-4 h-4" /> Scan / Foto Struk
              </button>
              <button onClick={openAdd} className="flex items-center gap-2.5 px-5 py-3 rounded-2xl text-sm sm:text-base font-bold text-white transition-all shadow-lg shadow-emerald-500/30" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                <Plus className="w-4 h-4" /> Tambah Transaksi
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Pemasukan", value: fmt(totalPemasukan), icon: TrendingUp, color: "from-green-500 to-emerald-600" },
          { label: "Total Pengeluaran", value: fmt(totalPengeluaran), icon: TrendingDown, color: "from-red-500 to-rose-600" },
          { label: "Saldo Kas", value: fmt(saldo), icon: Wallet, color: saldo >= 0 ? "from-blue-500 to-blue-600" : "from-red-500 to-red-600" },
        ].map(s => (
          <GlassCard key={s.label} className="flex items-center gap-4">
            <div className={`p-3 rounded-xl bg-gradient-to-br ${s.color}`}><s.icon className="w-5 h-5 text-white" /></div>
            <div><p className="text-xs text-white/60">{s.label}</p><p className="font-bold text-lg">{s.value}</p></div>
          </GlassCard>
        ))}
      </div>

      <GlassCard>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input 
            className="glass-input w-full pl-12 pr-6 py-4 rounded-2xl text-base" 
            placeholder="Cari keterangan atau tipe..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-xs uppercase text-white/50 border-b border-white/10">
              <th className="text-left py-3 px-2">Tanggal</th>
              <th className="text-left py-3 px-2">Keterangan</th>
              <th className="text-left py-3 px-2">Tipe</th>
              <th className="text-right py-3 px-2">Jumlah</th>
              {isAdmin && <th className="text-right py-3 px-2">Aksi</th>}
            </tr></thead>
            <tbody>
              {filteredKas.length === 0 ? (
                <tr><td colSpan={isAdmin ? 5 : 4} className="text-center py-8 text-white/40">Belum ada transaksi.</td></tr>
              ) : filteredKas.map(k => (
                <tr key={k.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="py-3 px-2 text-white/60">
                    {mounted ? (() => {
                      const d = new Date(k.tanggal);
                      return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("id-ID");
                    })() : "..."}
                  </td>
                  <td className="py-3 px-2 font-medium">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span>{k.keterangan}</span>
                      {k.buktiFoto && (
                        <button
                          onClick={() => setPreviewNota(k.buktiFoto || null)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 text-[11px] font-bold border border-violet-500/30 transition-all cursor-pointer"
                          title="Klik untuk melihat foto struk"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>Lihat Nota</span>
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${k.tipe === "pemasukan" ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                      {k.tipe === "pemasukan" ? "Pemasukan" : "Pengeluaran"}
                    </span>
                  </td>
                  <td className={`py-3 px-2 text-right font-semibold ${k.tipe === "pemasukan" ? "text-green-400" : "text-red-400"}`}>
                    {k.tipe === "pemasukan" ? "+" : "-"}{fmt(k.jumlah)}
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-2 text-right">
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => openEdit(k)} className="p-1.5 rounded-lg hover:bg-blue-500/20 text-blue-400 transition-colors"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(k.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">{editId ? "Edit Transaksi" : "Tambah Transaksi"}</h3>
                <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-4">
                {[
                  { key: "tanggal", label: "Tanggal", type: "date" },
                  { key: "keterangan", label: "Keterangan", type: "text" },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-sm font-medium mb-1.5 text-white/80">{f.label}</label>
                    <input type={f.type} className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" value={(form as Record<string, string>)[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">Tipe</label>
                  <select className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" value={form.tipe} onChange={e => setForm({ ...form, tipe: e.target.value })}>
                    <option value="pemasukan" className="bg-slate-800">Pemasukan</option>
                    <option value="pengeluaran" className="bg-slate-800">Pengeluaran</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">Jumlah (Rp)</label>
                  <input type="number" className="glass-input w-full px-5 py-3.5 rounded-2xl text-base" value={form.jumlah} onChange={e => setForm({ ...form, jumlah: e.target.value })} />
                </div>
              </div>
              <div className="flex gap-4 mt-8">
                <button onClick={() => setShowModal(false)} className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold transition-colors">Batal</button>
                <button onClick={handleSave} disabled={loading} className="flex-1 py-4 rounded-2xl text-base font-bold text-white transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-60" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Scan / Foto Struk Pembelian Otomatis */}
      <ScanStrukModal
        isOpen={showScanModal}
        onClose={() => setShowScanModal(false)}
        onSuccess={(newRecord) => {
          setKasList([newRecord, ...kasList]);
        }}
      />

      {/* Modal Preview Foto Nota / Struk Pembelian */}
      <AnimatePresence>
        {previewNota && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={() => setPreviewNota(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-lg w-full bg-slate-900 border border-white/20 rounded-3xl p-4 overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
                <span className="text-sm font-bold flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-violet-400" />
                  Bukti Nota / Struk Pembelian
                </span>
                <button
                  onClick={() => setPreviewNota(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
              <div className="rounded-2xl overflow-hidden max-h-[70vh] bg-black flex items-center justify-center">
                <img
                  src={previewNota}
                  alt="Bukti Struk"
                  className="max-h-[70vh] w-auto object-contain rounded-xl"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
