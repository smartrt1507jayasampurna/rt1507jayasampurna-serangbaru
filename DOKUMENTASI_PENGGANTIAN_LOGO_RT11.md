# DOKUMENTASI PENGGANTIAN LOGO RT 11 RW 16 MARGAHAYU BEKASI PADA DASHBOARD

**Tanggal Implementasi:** 26 November 2026  
**Fitur:** Dukungan Logo Dinamis pada Kartu Ucapan Salam Dashboard & Penambahan Aset Logo RT 11 RW 16 Margahayu  
**Branch / Commit:** `main` / `d166037`  

---

## 1. DESKRIPSI PERUBAHAN
Sebelumnya, logo di samping tulisan *"Selamat Pagi/Siang/Sore/Malam, [Nama]! 👋"* pada dashboard utama masih tertaut secara statis ke berkas bawaan `/images/logo.png`.

Pembaruan ini membuat logo kartu ucapan salam tersebut menjadi **100% dinamis**, membaca identitas logo dari database masing-masing lingkungan RT (`/api/settings/identity`), serta menambahkan aset logo baru **RT 11 RW 16 Margahayu Bekasi** yang diunggah oleh pengguna.

---

## 2. BERKAS YANG DIUBAH / DITAMBAHKAN

### A. Aset Gambar Baru
- **Path Berkas:** `public/images/logo-rt11.jpg`
- **Deskripsi:** Logo resmi RT 11 RW 16 Margahayu Bekasi bertema *Lingkungan Bersih Hidup Sehat Warga Sejahtera (Reduce, Reuse, Recycle)*.

### B. Komponen Dashboard Utama (`src/components/views/DashboardView.tsx`)
1. Menambahkan pemanggilan state identitas logo:
   ```tsx
   const [logoUrl, setLogoUrl] = useState("/images/logo-rt.png");

   useEffect(() => {
     fetch("/api/settings/identity")
       .then((res) => res.json())
       .then((data) => {
         if (data && data.logo_url) {
           setLogoUrl(data.logo_url);
         }
       })
       .catch(() => {});
   }, []);
   ```
2. Mengubah kartu greeting agar menampilkan logo dinamis dengan bingkai modern:
   ```tsx
   {/* Greeting */}
   <GlassCard className="flex flex-col md:flex-row items-center gap-6">
     <div className="w-20 h-20 md:w-24 md:h-24 shrink-0 rounded-2xl overflow-hidden bg-white/5 border border-white/10 p-1 flex items-center justify-center shadow-lg">
       <img src={logoUrl} alt="Logo RT" className="w-full h-full object-contain drop-shadow" />
     </div>
     <div className="text-center md:text-left">
       <h2 className="text-2xl font-bold">{greeting}, <span className="text-blue-300">{userName}</span>! 👋</h2>
       <p className="text-white/60 mt-1 text-sm">
         {dateStr}
       </p>
     </div>
   </GlassCard>
   ```

### C. Menu Pengaturan Identitas (`src/components/views/IdentitySettingsCard.tsx`)
Menambahkan tombol preset cepat untuk memilih **Logo RT 11 RW 16**:
```tsx
{/* Pilihan Preset Cepat Logo RT */}
<div className="flex flex-wrap gap-2.5 mb-3">
  <button
    type="button"
    onClick={() => setForm((prev) => ({ 
      ...prev, 
      logo_url: "/images/logo-rt11.jpg", 
      rt_name: "RT 11", 
      rw_name: "RW 16", 
      wilayah_name: "Margahayu Bekasi" 
    }))}
    className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
  >
    <img src="/images/logo-rt11.jpg" alt="RT 11" className="w-5 h-5 rounded-full object-cover" />
    Pilih Logo RT 11 RW 16
  </button>
  ...
</div>
```

---

## 3. PANDUAN PENGAKTIFAN PADA WEBSITE KEDUA (RT 11)

1. Buka dan login ke dashboard **Website Kedua** sebagai administrator.
2. Masuk ke menu **Pengaturan** di sidebar sebelah kiri.
3. Pada kartu **"Pengaturan Identitas RT, RW & Logo Aplikasi"**, klik tombol cepat bertuliskan:
   👉 **`Pilih Logo RT 11 RW 16`**
   *(Form Nama RT, RW, dan Wilayah akan otomatis terisi RT 11, RW 16, Margahayu Bekasi).*
4. Klik tombol **"Simpan Identitas & Logo"**.
5. Buka kembali halaman Dashboard utama: Logo RT 11 yang baru langsung tampil indah di samping ucapan *Selamat Pagi/Siang!*
