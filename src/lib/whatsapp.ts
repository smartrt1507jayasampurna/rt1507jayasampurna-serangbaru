/**
 * Utility Integrasi WhatsApp untuk SMART RT
 * Mendukung Direct WhatsApp Link (wa.me) & Cloud WhatsApp Gateway (Fonnte)
 */

export function cleanPhoneNumber(phone?: string | null): string {
  if (!phone) return "";
  let cleaned = phone.replace(/[^0-9]/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.slice(1);
  } else if (cleaned.startsWith("+62")) {
    cleaned = cleaned.slice(1);
  } else if (!cleaned.startsWith("62")) {
    cleaned = "62" + cleaned;
  }
  return cleaned;
}

export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = cleanPhoneNumber(phone);
  const encodedText = encodeURIComponent(message);
  if (!cleanPhone) {
    return `https://wa.me/?text=${encodedText}`;
  }
  return `https://wa.me/${cleanPhone}?text=${encodedText}`;
}

export interface PanicAlertData {
  namaPelapor: string;
  lokasi: string;
  kategori: string;
  keterangan?: string | null;
  gpsCoords?: string | null;
  noHp?: string | null;
  waktu?: string;
  rtName?: string;
  appTitle?: string;
}

export function formatPanicAlertMessage(data: PanicAlertData): string {
  const waktu = data.waktu || new Date().toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" });
  const rtLabel = data.rtName || "RT 04";
  const appLabel = data.appTitle || "SMART RT";
  let mapLink = "";
  if (data.gpsCoords) {
    mapLink = `\n📍 *Lokasi GPS:* https://maps.google.com/?q=${data.gpsCoords}`;
  }

  return `🚨 *SINYAL DARURAT ${appLabel} ${rtLabel}* 🚨
================================
⚠️ *BANTUAN SEGERA DIBUTUHKAN!*

👤 *Pelapor:* ${data.namaPelapor}
🏠 *Alamat / Rumah:* ${data.lokasi}
📞 *Kontak:* ${data.noHp || "-"}
🏷️ *Kategori:* ${data.kategori}
⏰ *Waktu Kejadian:* ${waktu}
📝 *Keterangan:* ${data.keterangan || "Membutuhkan pertolongan darurat segera!"}${mapLink}

================================
_Pesan darurat otomatis dari Aplikasi ${appLabel} Citizen Management. Mohon petugas satpam & pengurus segera menuju lokasi!_`;
}

export function formatSuratNotification(surat: {
  type: string;
  pemohon: string;
  status: string;
  noSurat?: string;
  rtName?: string;
  rwName?: string;
  wilayahName?: string;
  appTitle?: string;
}): string {
  const rtLabel = surat.rtName || "RT 04";
  const rwLabel = surat.rwName || "RW 016";
  const wilayahLabel = surat.wilayahName || "Margahayu";
  const appLabel = surat.appTitle || "SMART RT";

  return `📄 *NOTIFIKASI SURAT PENGANTAR ${rtLabel}*
----------------------------------------
Halo Sdr/i *${surat.pemohon}*,

Permohonan surat Anda:
📌 *Jenis Surat:* ${surat.type}
🔖 *Nomor Surat:* ${surat.noSurat || "Sedang diproses"}
📊 *Status Saat Ini:* *${surat.status}*

Silakan cek berkas surat Anda di aplikasi ${appLabel}.
Terima kasih!
- Pengurus ${rtLabel} ${rwLabel} ${wilayahLabel}`;
}

export async function sendFonnteMessage(phone: string, message: string, token: string) {
  try {
    const cleanPhone = cleanPhoneNumber(phone);
    if (!cleanPhone || !token) {
      return { success: false, error: "Nomor telepon atau token Fonnte kosong" };
    }

    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target: cleanPhone,
        message: message,
      }),
    });

    const data = await res.json();
    return { success: res.ok, data };
  } catch (error: any) {
    console.error("Gagal mengirim pesan Fonnte:", error);
    return { success: false, error: error.message };
  }
}

