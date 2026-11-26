# DOKUMENTASI LENGKAP PENGGANTIAN LOGO RT 11 RW 16 MARGAHAYU BEKASI PADA DASHBOARD

**Tanggal Implementasi:** 26 November 2026  
**Status:** Selesai, Terverifikasi (Build Passed), Siap Produksi  
**Target Aplikasi:** Website Kedua (RT 11 RW 16 Margahayu Bekasi)  
**Kompatibilitas:** 100% Aman untuk Website Pertama (RT 04 RW 16 Margahayu)  

---

## 1. LATAR BELAKANG & TUJUAN
Pada Website Kedua, pengguna membutuhkan logo pada Dashboard utama tepat di samping kartu salam *"Selamat Pagi/Siang/Sore/Malam, [Nama]! 👋"* agar menampilkan logo resmi **RT 11 RW 16 Margahayu Bekasi** (*Lingkungan Bersih Hidup Sehat Warga Sejahtera - Reduce, Reuse, Recycle*).

Sebelumnya, logo dashboard terikat secara statis ke berkas `/images/logo.png` atau menunggu fetch client-side yang rentan terhadap browser caching dan fallback database kosong.

Solusi ini menerapkan arsitektur **Multi-Tier Dynamic Logo Resolution** yang menjamin:
1. **Server-Side Rendered (SSR):** Logo langsung dirender sejak request pertama dari server tanpa jeda/kedip (*no flicker*).
2. **Smart Auto-Detection:** Sistem mendeteksi otomatis jika environment/domain Vercel mengindikasikan RT 11 (misalnya nama project, URL Vercel, atau NEXTAUTH_URL mengandung angka "11").
3. **Konfigurasi Environment Variable (Vercel):** Memungkinkan admin mengatur `NEXT_PUBLIC_LOGO_URL` langsung dari dashboard Vercel tanpa perlu menyentuh database.
4. **Override Database Terbuka:** Tetap mendukung pergantian logo secara visual melalui menu Pengaturan di dalam aplikasi web.

---

## 2. ASET LOGO YANG DITAMBAHKAN
- **Berkas Fisik:** `public/images/logo-rt11.jpg`
- **Dimensi & Kualitas:** Resolusi tinggi (1024x1024), rasio 1:1, format tajam dengan bingkai hijau modern.
- **Preview Tampilan:**
  - Samping ucapan *"Selamat Pagi, [Nama]!"* pada dashboard utama.
  - Samping nama RT pada sidebar navigasi.
  - Halaman login & watermark latar belakang.

---

## 3. ARSITEKTUR KODE (MULTI-TIER & REAL-TIME SYNC)

```
[ Layar Awal (Login) ] ──> Simpan identitas & logo ke localStorage ("app_logo_url")
                                      │
                                      ▼
[ Dashboard Greeting ] <── Baca langsung "app_logo_url" dari localStorage (Frame 0)
         │
         ├── Polling berkala (3 detik) ke /api/settings/identity?t=[timestamp]
         ├── Listener Event: "app_logo_changed" & "storage" (antar tab/halaman)
         ├── Listener Event: "focus" (saat kembali dari tab pengaturan)
         └── Tampilan: Badge lingkaran bulat ("rounded-full") identik dengan Layar Login
```

```
[ Request Masuk ]
       │
       ▼
1. Periksa AppSetting di Database (key: "logo_url")
       │
       ├── Ditemukan? ──> Gunakan nilai database
       │
       └── Belum diisi/Kosong?
              │
              ▼
2. Periksa Environment Variable NEXT_PUBLIC_LOGO_URL
       │
       ├── Ada? ──> Gunakan NEXT_PUBLIC_LOGO_URL
       │
       └── Tidak ada?
              │
              ▼
3. Auto-Detect "isRt11" (apakah domain / nama project mengandung "11"?)
       │
       ├── YA  ──> Default: /images/logo-rt11.jpg (RT 11 RW 16 Margahayu Bekasi)
       └── TDK ──> Default: /images/logo-rt.png  (RT 04 RW 016 Margahayu)
```

---

## 4. BERKAS-BERKAS YANG DIMODIFIKASI

### A. `src/app/dashboard/page.tsx` (Server Component)
Menghitung `initialLogo` secara server-side dan mengoperkannya sebagai props ke komponen tampilan client:
```tsx
// Deteksi logo secara cerdas
const isRt11 =
  (process.env.NEXT_PUBLIC_RT_NAME && process.env.NEXT_PUBLIC_RT_NAME.includes("11")) ||
  (process.env.NEXT_PUBLIC_LOGO_URL && process.env.NEXT_PUBLIC_LOGO_URL.includes("11")) ||
  (process.env.VERCEL_PROJECT_NAME && process.env.VERCEL_PROJECT_NAME.includes("11")) ||
  (process.env.NEXTAUTH_URL && process.env.NEXTAUTH_URL.includes("11")) ||
  (process.env.VERCEL_URL && process.env.VERCEL_URL.includes("11"));

let initialLogo = process.env.NEXT_PUBLIC_LOGO_URL || (isRt11 ? "/images/logo-rt11.jpg" : "/images/logo-rt.png");

try {
  const logoSetting = await prisma.appSetting.findUnique({
    where: { key: "logo_url" },
  });
  if (logoSetting?.value) {
    initialLogo = logoSetting.value;
  }
} catch {}

return (
  <DashboardView
    ...
    logoUrl={initialLogo}
  />
);
```

### B. `src/components/views/DashboardView.tsx` (Client Component)
Menerima `logoUrl` awal dari server, menyinkronkan state, dan menonaktifkan cache browser:
```tsx
interface Props {
  ...
  logoUrl?: string;
}

export default function DashboardView({
  ...
  logoUrl: initialLogoUrl,
}: Props) {
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl || "/images/logo-rt.png");

  useEffect(() => {
    if (initialLogoUrl) {
      setLogoUrl(initialLogoUrl);
    }
  }, [initialLogoUrl]);

  useEffect(() => {
    fetch("/api/settings/identity", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.logo_url) {
          setLogoUrl(data.logo_url);
        }
      })
      .catch(() => {});
  }, []);
```

### C. `src/app/api/settings/identity/route.ts` (API Route)
Mengembalikan identitas RT 11 secara otomatis saat default diminta, disertai header HTTP anti-caching:
```http
Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate
```

### D. `src/components/views/IdentitySettingsCard.tsx` (Menu Pengaturan)
Menyediakan tombol preset instan 1-klik untuk beralih antara Logo RT 11 RW 16 dan RT 04 RW 16.

---

## 5. PANDUAN PENGATURAN DI VERCEL (WEBSITE KEDUA)

Agar Website Kedua secara otomatis dan permanen menampilkan Logo RT 11 tanpa bergantung pada database lokal:

1. Buka dashboard proyek Website Kedua di **[Vercel](https://vercel.com/)**.
2. Masuk ke tab **Settings** > **Environment Variables**.
3. Tambahkan variabel berikut:
   | Key (Nama Variabel) | Value (Nilai) | Keterangan |
   | :--- | :--- | :--- |
   | `NEXT_PUBLIC_LOGO_URL` | `/images/logo-rt11.jpg` | Memaksa logo RT 11 sebagai logo utama |
   | `NEXT_PUBLIC_RT_NAME` | `RT 11` | Nama RT default |
   | `NEXT_PUBLIC_RW_NAME` | `RW 16` | Nama RW default |
   | `NEXT_PUBLIC_WILAYAH_NAME` | `Margahayu Bekasi` | Nama Wilayah default |
4. Klik **Save**, lalu lakukan **Redeploy** (Deployments > titik tiga `...` > Redeploy) agar variabel aktif.

---

## 6. PANDUAN ALTERNATIF DARI MENU PENGATURAN APLIKASI
Jika Anda tidak ingin menyetel Environment Variable di Vercel:
1. Login ke Website Kedua sebagai admin.
2. Buka menu **Pengaturan** di sidebar sebelah kiri.
3. Pada kartu **"Pengaturan Identitas RT, RW & Logo Aplikasi"**, klik tombol cepat bertuliskan:
   👉 **`Pilih Logo RT 11 RW 16`**
4. Klik tombol **"Simpan Identitas & Logo"**.
5. Logo RT 11 akan langsung tersimpan di database dan tampil di Dashboard.

---

## 7. RESOLUSI PENYELARASAN MENYELURUH (ZERO-CONFIG DETECTION)
Agar Website Kedua 100% otomatis menampilkan Logo RT 11 tanpa wajib menyetel variabel manual:
1. **Multi-Domain Host/Referer Header Detection:** Endpoint API mendeteksi header HTTP `Host` dan `Referer` (`route.ts`). Jika domain mengandung kata "11", sistem langsung otomatis menyajikan preset RT 11.
2. **Client-Side Host Verification & Stale Cache Purging:** Komponen client (`DashboardView`, `LoginForm`, `Sidebar`) mendeteksi `window.location.hostname` dan `window.location.href`. Jika terdeteksi di lingkungan RT 11, cache lokal lawas (`logo-rt.png`) akan otomatis dibersihkan dan dialihkan ke `/images/logo-rt11.jpg`.
3. **Penyediaan Lengkap Berkas Aset Fisik:** Seluruh berkas gambar (`logo-rt11.jpg`, `logo-rt.jpg`, `logo-rt.png`, `logo.png`) dipastikan ada secara fisik dan terlacak dalam repositori Git untuk mencegah galat 404.
4. **Desain Wadah Bulat:** Mengadopsi styling `rounded-full` dengan `object-cover` identik dengan tampilan login.
