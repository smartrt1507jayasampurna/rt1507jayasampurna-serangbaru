# Dokumentasi Fitur: Pengaturan Identitas RT, RW, dan Logo Aplikasi
**SMART RT Next.js Application**

Dokumen ini memuat arsitektur lengkap, skema basis data, dan seluruh kode sumber (source code) implementasi form pengaturan dinamis nama RT, RW, nama wilayah/kelurahan, judul aplikasi, dan upload logo resmi RT yang tampil pada layar awal (*login*) serta sidebar aplikasi.

---

## Daftar Isi
1. [Gambaran Fitur & Alur Kerja](#1-gambaran-fitur--alur-kerja)
2. [Penyimpanan Basis Data (`AppSetting`)](#2-penyimpanan-basis-data-appsetting)
3. [API Endpoint Pengaturan Identitas (`src/app/api/settings/identity/route.ts`)](#3-api-endpoint-pengaturan-identitas-srcappapisettingsidentityroutets)
4. [Komponen Form Pengaturan Identitas & Logo (`src/components/views/IdentitySettingsCard.tsx`)](#4-komponen-form-pengaturan-identitas--logo-srccomponentsviewsidentitysettingscardtsx)
5. [Integrasi Tab Menu Pengaturan (`src/components/views/PengaturanView.tsx`)](#5-integrasi-tab-menu-pengaturan-srccomponentsviewspengaturanviewtsx)
6. [Tampilan Awal / Layar Login Dinamis (`src/app/login/LoginForm.tsx`)](#6-tampilan-awal--layar-login-dinamis-srcapploginloginformtsx)
7. [Sinkronisasi Header Sidebar (`src/components/layout/Sidebar.tsx`)](#7-sinkronisasi-header-sidebar-srccomponentslayoutsidebartsx)

---

## 1. Gambaran Fitur & Alur Kerja
Fitur ini memberikan kendali penuh kepada pengurus RT untuk mempersonalisasi aplikasi SMART RT sesuai identitas rukun tetangga masing-masing:
1. **Form Khusus di Menu Pengaturan:**
   - Ditempatkan pada tab pertama di menu **Pengaturan Sistem** (`/dashboard/pengaturan`).
   - Field yang dapat disesuaikan:
     - **Nama / Nomor RT:** (misal: "RT 04" atau "RT 05")
     - **Nama / Nomor RW:** (misal: "RW 016" atau "RW 018")
     - **Nama Wilayah / Kelurahan:** (misal: "MARGAHAYU, BEKASI TIMUR")
     - **Judul Aplikasi:** (misal: "SMART RT" atau "SMART WARGA")
     - **Upload File Logo Baru:** Mendukung file gambar PNG (transparan), JPG, SVG, atau WEBP dengan kompresi cerdas via Canvas browser agar ringan dan cepat dimuat.
2. **Pratinjau Layar Awal Real-Time (Live Preview):**
   - Di sisi kanan form, pengurus dapat langsung melihat simulasi tampilan login secara real-time saat mengetik atau mengganti logo.
3. **Penerapan Otomatis ke Tampilan Awal & Layar Aplikasi:**
   - **Layar Login (`/login`):**
     - Logo berputar & bercahaya di bagian tengah atas otomatis berganti logo baru.
     - Watermark logo besar semi-transparan di latar belakang otomatis berganti logo baru.
     - Judul aplikasi dan teks sub-judul nama RT/RW langsung mengikuti setting terbaru.
   - **Sidebar Menu (`Sidebar.tsx`):**
     - Logo kecil dan label RT/RW di pojok atas menu samping otomatis tersinkronisasi.

---

## 2. Penyimpanan Basis Data (`AppSetting`)

Pengaturan identitas disimpan secara fleksibel dan persisten ke dalam model `AppSetting` (didukung di Turso Cloud dan SQLite lokal):
- `rt_name`: Nilai teks nama RT (Default: `"RT 04"`).
- `rw_name`: Nilai teks nama RW (Default: `"RW 016"`).
- `wilayah_name`: Nilai teks wilayah/desa/kelurahan (Default: `"MARGAHAYU"`).
- `app_title`: Nilai judul aplikasi (Default: `"SMART RT"`).
- `logo_url`: URL logo atau Base64 Data URL dari gambar yang diupload (Default: `"/images/logo-rt.png"`).

---

## 3. API Endpoint Pengaturan Identitas (`src/app/api/settings/identity/route.ts`)

Menyediakan akses publik `GET` (agar layar login dapat memuat logo sebelum autentikasi) dan akses terproteksi `POST` (hanya admin/pengurus yang dapat menyimpan perubahan).

```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: {
          in: ["rt_name", "rw_name", "wilayah_name", "app_title", "logo_url"],
        },
      },
    });

    const config: Record<string, string> = {
      rt_name: "RT 04",
      rw_name: "RW 016",
      wilayah_name: "MARGAHAYU",
      app_title: "SMART RT",
      logo_url: "/images/logo-rt.png",
    };

    settings.forEach((s) => {
      if (s.value) config[s.key] = s.value;
    });

    return NextResponse.json(config);
  } catch (error: any) {
    console.error("Gagal mengambil identitas RT/RW:", error);
    return NextResponse.json(
      {
        rt_name: "RT 04",
        rw_name: "RW 016",
        wilayah_name: "MARGAHAYU",
        app_title: "SMART RT",
        logo_url: "/images/logo-rt.png",
      },
      { status: 200 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json(
        { error: "Akses ditolak: Hanya admin yang dapat mengubah identitas RT/RW" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { rt_name, rw_name, wilayah_name, app_title, logo_url } = body;

    const entries = [
      { key: "rt_name", value: rt_name || "RT 04" },
      { key: "rw_name", value: rw_name || "RW 016" },
      { key: "wilayah_name", value: wilayah_name || "MARGAHAYU" },
      { key: "app_title", value: app_title || "SMART RT" },
      { key: "logo_url", value: logo_url || "/images/logo-rt.png" },
    ];

    for (const entry of entries) {
      await prisma.appSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: { key: entry.key, value: entry.value },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Identitas RT, RW, dan Logo berhasil diperbarui!",
    });
  } catch (error: any) {
    console.error("Gagal menyimpan identitas RT/RW:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

---

## 4. Komponen Form Pengaturan Identitas & Logo (`src/components/views/IdentitySettingsCard.tsx`)

Menyediakan antarmuka interaktif dengan fitur:
- Pemilihan berkas gambar logo lokal dengan kompresi kanvas ke resolusi optimal 400x400.
- Tombol reset kembali ke logo bawaan (*default*).
- Live preview miniatur layar awal login.

---

## 5. Integrasi Tab Menu Pengaturan (`src/components/views/PengaturanView.tsx`)

Tab navigasi pengaturan diperbarui menjadi 3 bagian:
1. 🏛️ **Identitas RT/RW & Logo**
2. 📱 **Integrasi WhatsApp & Kontak Darurat**
3. 👥 **Manajemen User (Pengguna)**

---

## 6. Tampilan Awal / Layar Login Dinamis (`src/app/login/LoginForm.tsx`)

Pada layar `/login`, data identitas diambil secara asinkronus saat komponen dimuat:
- Logo pusat menggunakan `identity.logo_url`.
- Watermark latar belakang menggunakan `identity.logo_url`.
- Teks judul menggunakan `identity.app_title`.
- Teks sub-judul menampilkan `${identity.rt_name} ${identity.rw_name} ${identity.wilayah_name}`.

---

## 7. Sinkronisasi Header Sidebar (`src/components/layout/Sidebar.tsx`)

Header menu navigasi samping otomatis menampilkan logo bundar RT, judul aplikasi, dan nama RT/RW secara dinamis.

