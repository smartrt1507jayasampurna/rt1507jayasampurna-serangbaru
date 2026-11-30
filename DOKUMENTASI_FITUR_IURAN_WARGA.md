# Dokumentasi Fitur: Menu Iuran Warga & Pengingat WhatsApp

**Tanggal Implementasi:** 30 November 2026  
**Status:** Selesai, Terverifikasi (`npx tsc --noEmit` & `npm run build` Lulus), Database Turso RT 11 & RT 04 Termigrasi  

---

## 1. Ringkasan Fitur
Menu **Iuran Warga** (`/dashboard/iuran`) dirancang untuk memudahkan Bendahara/Pengurus RT dalam mencatat, memantau, dan menagih iuran bulanan warga secara terstruktur:
1. **Input Data Wajib Iuran:** Bendahara dapat menambahkan **Nama Warga** (bisa memilih cepat dari Data Warga yang sudah ada atau mengetik manual), **Nominal Iuran per Bulan**, **No. HP / WhatsApp**, dan catatan/blok rumah.
2. **Tabel Matriks Tahunan (Januari – Desember):** Menampilkan seluruh daftar warga, nominal iuran, serta status pembayaran tiap bulan pada tahun yang dipilih. Bendahara cukup **mengklik kotak bulan** untuk menandai **Lunas (`✓`)** atau membatalkan.
3. **Pencarian Warga Belum Bayar (Filter Tunggakan):** Tombol **`Cari Warga Belum Bayar`** memfilter daftar warga yang memiliki tunggakan sampai bulan berjalan pada tahun tersebut, lengkap dengan perhitungan otomatis **jumlah bulan belum bayar** berdasarkan data pembayaran terakhir warga tersebut.
4. **Kirim Pesan Pengingat WhatsApp Otomatis:** Untuk setiap warga yang menunggak dan memiliki No. HP, muncul tombol **`Kirim Pesan WA`** yang langsung membuka WhatsApp dengan draf pesan berisi nama warga, identitas RT/RW, jumlah bulan tunggakan, bulan terakhir bayar, dan total nominal tagihan.
5. **Export Excel (`.xlsx`):** Rekap tabel tahunan dapat diunduh ke format Excel kapan saja.

---

## 2. Skema Database (`prisma/schema.prisma`)

Ditambahkan dua model baru yang saling berelasi:
- **`IuranWarga`:** Menyimpan master daftar warga wajib iuran (`id`, `namaWarga`, `noHp`, `nominal`, `keterangan`, `createdAt`, `updatedAt`).
- **`IuranPembayaran`:** Menyimpan catatan pelunasan per bulan dan tahun (`id`, `iuranWargaId`, `tahun`, `bulan`, `nominal`, `tanggalBayar`, `catatan`, dengan unique index pada `[iuranWargaId, tahun, bulan]`).

---

## 3. Daftar Berkas yang Dibuat / Diperbarui

| Berkas | Fungsi |
| :--- | :--- |
| [prisma/schema.prisma](file:///e:/BACKUP/gravity/smart-rt-nextjs/prisma/schema.prisma) | Menambahkan model `IuranWarga` dan `IuranPembayaran` |
| [src/app/api/iuran/route.ts](file:///e:/BACKUP/gravity/smart-rt-nextjs/src/app/api/iuran/route.ts) | Endpoint `GET` (daftar iuran + riwayat pembayaran) & `POST` (tambah warga iuran) |
| [src/app/api/iuran/[id]/route.ts](file:///e:/BACKUP/gravity/smart-rt-nextjs/src/app/api/iuran/[id]/route.ts) | Endpoint `PUT` (ubah data warga iuran) & `DELETE` (hapus warga iuran) |
| [src/app/api/iuran/toggle/route.ts](file:///e:/BACKUP/gravity/smart-rt-nextjs/src/app/api/iuran/toggle/route.ts) | Endpoint `POST` untuk toggle status lunas/belum bayar per bulan & tahun |
| [src/app/dashboard/iuran/page.tsx](file:///e:/BACKUP/gravity/smart-rt-nextjs/src/app/dashboard/iuran/page.tsx) | Server Component halaman `/dashboard/iuran` dengan proteksi `try/catch` & `safeIsoDate` |
| [src/components/views/IuranView.tsx](file:///e:/BACKUP/gravity/smart-rt-nextjs/src/components/views/IuranView.tsx) | Antarmuka tabel matriks tahunan, filter belum bayar, modal input, export Excel, & generator link WhatsApp |
| [src/components/layout/Sidebar.tsx](file:///e:/BACKUP/gravity/smart-rt-nextjs/src/components/layout/Sidebar.tsx) | Menambahkan item menu **Iuran Warga** di sidebar navigasi |

---

## 4. Logika Perhitungan Tunggakan & Pesan WhatsApp
- **Bulan Acuan:** Untuk tahun berjalan, sistem memeriksa mulai bulan Januari (`1`) sampai bulan berjalan saat ini (`currentMonth`). Untuk tahun sebelumnya, sistem memeriksa `1`–`12`.
- **Perhitungan Lama Tunggakan:**
  - Jika warga sudah pernah membayar sebelumnya (misal terakhir bayar **Agustus 2026**, dan sekarang **November 2026**), sistem menghitung selisih bulan: `(2026 × 12 + 11) - (2026 × 12 + 8) = 3 bulan`.
  - Jika warga belum pernah memiliki riwayat pembayaran sama sekali, sistem menghitung jumlah bulan yang belum dibayar pada tahun berjalan.
- **Format Nomor WA:** Nomor HP yang diawali `0` (misal `0812...`) otomatis dikonversi menjadi kode negara `62812...` saat membuat tautan `https://wa.me/...`.
