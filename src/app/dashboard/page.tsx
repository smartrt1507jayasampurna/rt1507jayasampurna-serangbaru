import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DashboardView from "@/components/views/DashboardView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userRole = (session?.user as any)?.role || "warga";
  const currentUserId = (session?.user as any)?.id || session?.user?.name || "";

  let warga: any[] = [];
  let kkCount = 0;
  let suratRequests: any[] = [];
  let kasRecords: any[] = [];
  let inventaris: any[] = [];
  let recentLaporan: any[] = [];

  try {
    const results = await Promise.all([
      prisma.warga.findMany(),
      prisma.kartuKeluarga.count(),
      userRole === "admin"
        ? prisma.suratRequest.findMany({ orderBy: { createdAt: "desc" } })
        : prisma.suratRequest.findMany({
            where: {
              OR: [{ userId: currentUserId }, { pemohon: session?.user?.name || "" }]
            },
            orderBy: { createdAt: "desc" }
          }),
      prisma.kasRT.findMany({ orderBy: { tanggal: "desc" } }),
      prisma.inventaris.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.laporan.findMany({
        orderBy: { tanggal: "desc" },
        take: 5
      }),
    ]);
    warga = results[0];
    kkCount = results[1];
    suratRequests = results[2];
    kasRecords = results[3];
    inventaris = results[4];
    recentLaporan = results[5];
  } catch (error) {
    console.error("Dashboard data fetch error (tables may not exist yet):", error);
  }

  // --- Demographic Statistics ---
  const now = new Date();
  const getAge = (birth: Date) => {
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
    return age;
  };

  const activeKKIds = new Set(warga.map(w => w.kartuKeluargaId).filter(id => id !== null));

  const demographicStats = {
    totalKK: activeKKIds.size,
    totalLaki: warga.filter(w => w.jenisKelamin === "Laki-laki").length,
    totalPerempuan: warga.filter(w => w.jenisKelamin === "Perempuan").length,
    ageGroups: {
      balita: { m: 0, f: 0, t: 0 }, // 0-10
      anak: { m: 0, f: 0, t: 0 },   // 11-20
      remaja: { m: 0, f: 0, t: 0 }, // 21-30
      dewasa: { m: 0, f: 0, t: 0 }, // 31-50
      lansia: { m: 0, f: 0, t: 0 }, // >50
    },
    bloodGroups: {} as Record<string, number>,
  };

  warga.forEach(w => {
    const age = getAge(w.tanggalLahir);
    const gender = w.jenisKelamin === "Laki-laki" ? 'm' : 'f';
    
    if (age <= 10) { demographicStats.ageGroups.balita[gender]++; demographicStats.ageGroups.balita.t++; }
    else if (age <= 20) { demographicStats.ageGroups.anak[gender]++; demographicStats.ageGroups.anak.t++; }
    else if (age <= 30) { demographicStats.ageGroups.remaja[gender]++; demographicStats.ageGroups.remaja.t++; }
    else if (age <= 50) { demographicStats.ageGroups.dewasa[gender]++; demographicStats.ageGroups.dewasa.t++; }
    else { demographicStats.ageGroups.lansia[gender]++; demographicStats.ageGroups.lansia.t++; }

    const bg = w.golonganDarah || "TIDAK TAHU";
    demographicStats.bloodGroups[bg] = (demographicStats.bloodGroups[bg] || 0) + 1;
  });

  // --- Financial Stats ---
  const totalPemasukan = kasRecords
    .filter((k) => k.tipe === "pemasukan")
    .reduce((sum, k) => sum + k.jumlah, 0);
  const totalPengeluaran = kasRecords
    .filter((k) => k.tipe === "pengeluaran")
    .reduce((sum, k) => sum + k.jumlah, 0);

  const recentKas = kasRecords.slice(0, 5).map(k => ({
    ...k,
    tanggal: k.tanggal.toISOString(),
  }));

  const recentInventaris = inventaris.slice(0, 5).map(i => ({
    ...i,
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString()
  }));

  const serializedLaporan = recentLaporan.map(l => ({
    ...l,
    tanggal: l.tanggal.toISOString(),
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString()
  }));

  const serializedSurats = suratRequests.map(s => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString()
  }));

  const serializedWarga = warga.map(w => ({
    id: w.id,
    nama: w.nama,
    nik: w.nik,
    tanggalLahir: w.tanggalLahir.toISOString(),
    jenisKelamin: w.jenisKelamin,
    golonganDarah: w.golonganDarah
  }));

  // Deteksi logo secara cerdas
  const isRt11 =
    (process.env.NEXT_PUBLIC_RT_NAME && process.env.NEXT_PUBLIC_RT_NAME.includes("11")) ||
    (process.env.NEXT_PUBLIC_LOGO_URL && process.env.NEXT_PUBLIC_LOGO_URL.includes("11")) ||
    (process.env.VERCEL_PROJECT_NAME && process.env.VERCEL_PROJECT_NAME.includes("11")) ||
    (process.env.NEXTAUTH_URL && process.env.NEXTAUTH_URL.includes("11")) ||
    (process.env.VERCEL_URL && process.env.VERCEL_URL.includes("11")) ||
    (process.env.DATABASE_URL && (process.env.DATABASE_URL.includes("supabase") || process.env.DATABASE_URL.includes("postgres"))) ||
    (process.env.DIRECT_URL && process.env.DIRECT_URL.includes("supabase"));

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
      userName={session?.user?.name || ""}
      userRole={userRole}
      currentUserId={currentUserId}
      wargaCount={warga.length}
      suratRequests={serializedSurats as any}
      saldoKas={totalPemasukan - totalPengeluaran}
      totalPemasukan={totalPemasukan}
      totalPengeluaran={totalPengeluaran}
      inventarisCount={inventaris.length}
      recentKas={recentKas as any}
      recentInventaris={recentInventaris as any}
      recentLaporan={serializedLaporan as any}
      demographics={demographicStats}
      wargaList={serializedWarga}
      logoUrl={initialLogo}
    />
  );
}
