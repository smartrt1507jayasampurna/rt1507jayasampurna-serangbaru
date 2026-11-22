/**
 * Utilitas Parser Teks Struk Pembelian (OCR)
 * Mengekstrak Tanggal, Keterangan / Nama Toko, dan Total Belanja secara cerdas
 */

export interface ParsedReceipt {
  tanggal: string; // format YYYY-MM-DD
  keterangan: string;
  total: number;
  rawText: string;
  confidence: number;
}

const BULAN_INDO: Record<string, string> = {
  jan: "01", januari: "01",
  feb: "02", februari: "02",
  mar: "03", maret: "03",
  apr: "04", april: "04",
  mei: "05",
  jun: "06", juni: "06",
  jul: "07", juli: "07",
  agu: "08", agustus: "08",
  sep: "09", september: "09",
  okt: "10", oktober: "10",
  nov: "11", november: "11",
  des: "12", desember: "12",
};

export function parseReceiptText(text: string): ParsedReceipt {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const todayStr = new Date().toISOString().split("T")[0];
  let detectedDate = todayStr;
  let detectedKeterangan = "";
  let detectedTotal = 0;

  // 1. Deteksi Tanggal
  // Format: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, DD.MM.YYYY
  const dateRegex = /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})\b/;
  const isoDateRegex = /\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/;
  const textualDateRegex = /\b(\d{1,2})\s+([a-zA-Z]{3,9})\s+(\d{4})\b/i;

  for (const line of lines) {
    const textMatch = line.match(textualDateRegex);
    if (textMatch) {
      const day = textMatch[1].padStart(2, "0");
      const monthKey = textMatch[2].toLowerCase();
      const year = textMatch[3];
      const monthNum = BULAN_INDO[monthKey];
      if (monthNum) {
        detectedDate = `${year}-${monthNum}-${day}`;
        break;
      }
    }

    const isoMatch = line.match(isoDateRegex);
    if (isoMatch) {
      const year = isoMatch[1];
      const month = isoMatch[2].padStart(2, "0");
      const day = isoMatch[3].padStart(2, "0");
      detectedDate = `${year}-${month}-${day}`;
      break;
    }

    const match = line.match(dateRegex);
    if (match) {
      const p1 = parseInt(match[1], 10);
      const p2 = parseInt(match[2], 10);
      let year = match[3];
      if (year.length === 2) year = `20${year}`;

      let day = p1;
      let month = p2;
      // Koreksi jika format MM/DD
      if (month > 12 && day <= 12) {
        const temp = day;
        day = month;
        month = temp;
      }

      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        detectedDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        break;
      }
    }
  }

  // 2. Deteksi Total Nominal Belanja (Pengeluaran)
  // Kata kunci indikator total
  const totalKeywords = [
    "grand total",
    "total akhir",
    "total bayar",
    "total belanja",
    "total tagihan",
    "total",
    "tot",
    "jumlah bayar",
    "jumlah total",
    "jumlah",
    "tunai",
    "cash",
    "subtotal",
    "sub total",
    "netto",
    "amount",
  ];

  const cleanNumber = (str: string): number => {
    // Normalisasi angka: buang Rp, spasi, huruf
    let s = str.replace(/rp/gi, "").trim();
    // Hilangkan desimal sen jika format ,00 atau .00 di akhir
    s = s.replace(/[,.]00$/, "");
    // Bersihkan titik ribuan atau koma
    s = s.replace(/[^0-9]/g, "");
    return parseInt(s, 10) || 0;
  };

  let maxFoundWithKeyword = 0;
  const allNumbersFound: number[] = [];

  for (const line of lines) {
    const lower = line.toLowerCase();
    const hasKeyword = totalKeywords.some((kw) => lower.includes(kw));

    // Cari deretan angka nominal
    const numberMatches = line.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d{3,9})/gi);
    if (numberMatches) {
      for (const numStr of numberMatches) {
        const val = cleanNumber(numStr);
        // Abaikan angka seperti nomor telp, tanggal, atau kode kasir (> 50 juta untuk RT biasanya jarang)
        if (val >= 500 && val < 50000000) {
          allNumbersFound.push(val);
          if (hasKeyword && val > maxFoundWithKeyword) {
            maxFoundWithKeyword = val;
          }
        }
      }
    }
  }

  // Jika ketemu nominal dekat keyword "TOTAL" / "JUMLAH", utamakan itu
  if (maxFoundWithKeyword > 0) {
    detectedTotal = maxFoundWithKeyword;
  } else if (allNumbersFound.length > 0) {
    // Fallback: ambil angka nominal yang terbesar di struk
    detectedTotal = Math.max(...allNumbersFound);
  }

  // 3. Deteksi Keterangan / Nama Toko
  // Baris 1-4 yang tidak kosong dan bukan tanggal/angka biasanya adalah nama toko/keperluan
  const candidateNames: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const l = lines[i];
    // Abaikan jika baris hanya angka atau tanggal
    if (!l.match(/^(?:no|tgl|tanggal|telp|hp|\d)/i) && l.length > 3) {
      candidateNames.push(l);
    }
  }

  if (candidateNames.length > 0) {
    detectedKeterangan = `Struk: ${candidateNames[0]}`;
  } else {
    detectedKeterangan = "Pengeluaran Operasional / Belanja RT";
  }

  return {
    tanggal: detectedDate,
    keterangan: detectedKeterangan,
    total: detectedTotal,
    rawText: text,
    confidence: detectedTotal > 0 ? 0.85 : 0.5,
  };
}

