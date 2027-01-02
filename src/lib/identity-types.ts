export interface AppIdentity {
  rt_name: string;
  rw_name: string;
  wilayah_name: string;
  kecamatan: string;
  kota_kabupaten: string;
  kodepos: string;
  app_title: string;
  logo_url: string;
  kop_logo_url: string;
}

export const IDENTITY_KEYS: readonly (keyof AppIdentity)[] = [
  "rt_name",
  "rw_name",
  "wilayah_name",
  "kecamatan",
  "kota_kabupaten",
  "kodepos",
  "app_title",
  "logo_url",
  "kop_logo_url",
] as const;

export const DEFAULT_IDENTITY: AppIdentity = {
  rt_name: "RT 04",
  rw_name: "RW 016",
  wilayah_name: "MARGAHAYU",
  kecamatan: "",
  kota_kabupaten: "KOTA BEKASI",
  kodepos: "",
  app_title: "SMART RT",
  logo_url: "/images/logo-rt.png",
  kop_logo_url: "",
};

/**
 * Header baris pertama pada kop surat, contoh:
 * "KOTA BEKASI" -> "PEMERINTAH KOTA BEKASI"
 * "PEMERINTAH KABUPATEN BOGOR" -> "PEMERINTAH KABUPATEN BOGOR"
 * "" -> ""
 */
export function formatKopPemerintah(kotaKabupaten?: string): string {
  const val = (kotaKabupaten || "").trim();
  if (!val) return "";
  if (/^pemerintah\b/i.test(val)) return val.toUpperCase();
  return `PEMERINTAH ${val.toUpperCase()}`;
}

/**
 * Baris wilayah & kecamatan pada kop surat.
 */
export function formatKopWilayah(wilayah?: string, kecamatan?: string): string {
  const w = (wilayah || "").trim();
  const k = (kecamatan || "").trim();
  return [w, k].filter(Boolean).join(", ").toUpperCase();
}

/**
 * Nama kota/kabupaten singkat untuk tempat tanggal surat, contoh:
 * "KOTA BEKASI" -> "Bekasi"
 * "KABUPATEN BOGOR" -> "Bogor"
 * "" -> ""
 */
export function formatSuratCityName(kotaKabupaten?: string): string {
  const val = (kotaKabupaten || "")
    .trim()
    .replace(/^pemerintah\s+/i, "")
    .replace(/^(kota|kabupaten|kab\.?)\s+/i, "")
    .trim();
  if (!val) return "";
  return val.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Frasa RT/RW + kelurahan + kecamatan (+ opsional kota/kabupaten) untuk isi surat.
 */
export function formatSuratWilayahPhrase(
  identity: Pick<AppIdentity, "rt_name" | "rw_name" | "wilayah_name" | "kecamatan" | "kota_kabupaten">,
  options?: { separator?: string; includeKota?: boolean; kelurahanPrefix?: boolean }
): string {
  const sep = options?.separator ?? " ";
  const kelPrefix = options?.kelurahanPrefix ?? true;
  const rtRw = `${(identity.rt_name || "").trim()}${sep}${(identity.rw_name || "").trim()}`.trim();
  const wilayah = (identity.wilayah_name || "").trim();
  const kec = (identity.kecamatan || "").trim();
  const kota = (identity.kota_kabupaten || "").trim();

  const parts: string[] = [];
  if (wilayah) {
    parts.push(kelPrefix && !/^(kelurahan|kel\.|desa)\b/i.test(wilayah) ? `Kelurahan ${wilayah}` : wilayah);
  }
  if (kec) {
    parts.push(/^(kecamatan|kec\.)\b/i.test(kec) ? kec : `Kecamatan ${kec}`);
  }
  if (options?.includeKota && kota) {
    const cleanKota = kota.replace(/^pemerintah\s+/i, "");
    parts.push(cleanKota.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()));
  }
  return [rtRw, parts.join(", ")].filter(Boolean).join(" ");
}

/**
 * Baris Kecamatan + Kota/Kabupaten + Kodepos untuk kop surat alternatif.
 */
export function formatKopKecamatanKota(
  kecamatan?: string,
  kotaKabupaten?: string,
  kodepos?: string
): string {
  const k = (kecamatan || "").trim();
  const kota = (kotaKabupaten || "").trim().replace(/^pemerintah\s+/i, "");
  const kp = (kodepos || "").trim();
  const parts: string[] = [];
  if (k) {
    parts.push(/^(kecamatan|kec\.)\b/i.test(k) ? k.toUpperCase() : `KECAMATAN ${k.toUpperCase()}`);
  }
  if (kota) parts.push(kota.toUpperCase());
  if (kp) parts.push(kp);
  return parts.join(" ");
}

/**
 * Escape HTML sederhana untuk mencegah XSS pada window cetak HTML.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
