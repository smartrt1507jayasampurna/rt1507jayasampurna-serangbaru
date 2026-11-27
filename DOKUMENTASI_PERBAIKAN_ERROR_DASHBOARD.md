# Dokumentasi Perbaikan Error "This page couldn’t load" & Pembersihan Logo Dashboard

## Ringkasan Perbaikan
Dokumen ini merangkum investigasi akar masalah, perbaikan crash SSR (Server-Side Rendering), dan pemulihan tampilan kartu ucapan salam Dashboard.

---

## 1. Akar Masalah (Root Cause Analysis)
1. **Penghapusan Logo di Kartu Ucapan Salam:**
   - Elemen badge logo di samping kartu ucapan salam dashboard telah dihapus sesuai permintaan agar tampilan kartu ucapan lebih bersih dan minimalis (file: `src/components/views/DashboardView.tsx`).

2. **Penyebab Error "This page couldn’t load" (Next.js 500 Error):**
   - **Serialisasi Tanggal LibSQL (Turso/SQLite):** Driver LibSQL mengembalikan kolom `DateTime` dalam bentuk `string` ISO literal, bukan objek native JavaScript `Date`.
   - Kode server components di subhalaman Dashboard (`/dashboard/warga`, `/dashboard/kas`, `/dashboard/laporan`, `/dashboard/inventaris`, `/dashboard/darurat`, `/dashboard/galeri`, `/dashboard/pengaturan`) memanggil `.toISOString()` langsung pada data database (misal `a.createdAt.toISOString()`), yang menyebabkan runtime error fatal:
     ```text
     TypeError: ...toISOString is not a function
     ```
   - **Ketiadaan Error Boundary:** Aplikasi sebelumnya tidak memiliki file `src/app/error.tsx` maupun `src/app/dashboard/error.tsx`. Saat terjadi unhandled exception pada server component, Next.js langsung menampilkan halaman error fallback bawaan:
     > *"This page couldn’t load. A server error occurred. Reload to try again."*
   - **Dynamic Server Usage pada Layout:** `src/app/dashboard/layout.tsx` belum mendeklarasikan `export const dynamic = "force-dynamic"`, sehingga pemanggilan sesi di layout memicu konflik rendering statis vs dinamis.

---

## 2. Solusi yang Diterapkan

### A. Utilitas Tanggal Aman Terpusat (`src/lib/date.ts`)
Dibuat modul pembantu universal yang dapat menangani objek `Date`, format string ISO, maupun angka timestamp tanpa pernah melempar error:
- `safeIsoDate(d: any, fallback?: string): string`
- `safeIsoDateNullable(d: any): string | null`

### B. Proteksi Seluruh Subhalaman Dashboard
Setiap halaman server-side di bawah `/dashboard` telah diperbarui dengan:
1. Penggunaan `safeIsoDate` untuk semua field tanggal.
2. Blok `try ... catch` fail-safe saat query Prisma, memastikan bahwa meskipun database mengalami jeda atau struktur belum siap, halaman tetap me-render antarmuka dengan graceful fallback tanpa crash 500.

Halaman yang telah diproteksi:
- [src/app/dashboard/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/page.tsx)
- [src/app/dashboard/warga/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/warga/page.tsx)
- [src/app/dashboard/kas/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/kas/page.tsx)
- [src/app/dashboard/laporan/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/laporan/page.tsx)
- [src/app/dashboard/inventaris/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/inventaris/page.tsx)
- [src/app/dashboard/darurat/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/darurat/page.tsx)
- [src/app/dashboard/galeri/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/galeri/page.tsx)
- [src/app/dashboard/pengaturan/page.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/pengaturan/page.tsx)

### C. Penambahan Error Boundary Graceful
1. [src/app/error.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/error.tsx) (Global Error Boundary)
2. [src/app/dashboard/error.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/error.tsx) (Dashboard Error Boundary)

Jika terjadi kendala koneksi atau data, pengguna akan disajikan UI interaktif dengan tombol **"Coba Lagi"** dan **"Kembali ke Dashboard"** alih-alih layar putih fatal.

### D. Optimasi Dashboard Layout
Pada [src/app/dashboard/layout.tsx](file:///E:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/layout.tsx):
- Menambahkan `export const dynamic = "force-dynamic"`.
- Proteksi rethrow untuk Next.js internal signal (`DYNAMIC_SERVER_USAGE` dan `NEXT_REDIRECT`).

---

## 3. Hasil Verifikasi
- Kompilasi TypeScript: `npx tsc --noEmit` -> **0 Error (Lolos)**
- Produksi Build: `npm run build` -> **Compiled successfully & All 22 routes generated (Lolos)**
- Git Repository: Telah dipush ke branch `main` pada `https://github.com/naureensadyda/smart-rt-app.git`.
