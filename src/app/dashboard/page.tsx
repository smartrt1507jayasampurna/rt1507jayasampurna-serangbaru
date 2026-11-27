import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DashboardView from "@/components/views/DashboardView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function safeGetAge(birth: any): number {
  if (!birth) return 0;
  const now = new Date();
  const b = birth instanceof Date ? birth : new Date(birth);
  if (isNaN(b.getTime())) return 0;
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return isNaN(age) || age < 0 ? 0 : age;
}

export default async function DashboardPage() {
  let session: any = null;
  try {
    session = await getServerSession(authOptions);
  } catch (err: any) {
    if (err?.digest?.startsWith?.("DYNAMIC_SERVER_USAGE") || err?.message === "NEXT_REDIRECT") {
      throw err;
    }
    console.error("DashboardPage session error:", err);
  }
  const userRole = (session?.user as any)?.role || "warga";
  const currentUserId = (session?.user as any)?.id || session?.user?.name || "";
  const userName = session?.user?.name || "";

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
      warga = results[0] || [];
      kkCount = results[1] || 0;
      suratRequests = results[2] || [];
      kasRecords = results[3] || [];
      inventaris = results[4] || [];
      recentLaporan = results[5] || [];
    } catch (error) {
      console.error("Dashboard data fetch error (tables may not exist yet):", error);
    }

    // --- Demographic Statistics ---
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
      const age = safeGetAge(w.tanggalLahir);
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
      .reduce((sum, k) => sum + (Number(k.jumlah) || 0), 0);
    const totalPengeluaran = kasRecords
      .filter((k) => k.tipe === "pengeluaran")
      .reduce((sum, k) => sum + (Number(k.jumlah) || 0), 0);

    const recentKas = kasRecords.slice(0, 5).map(k => ({
      ...k,
      tanggal: safeIsoDate(k.tanggal),
    }));

    const recentInventaris = inventaris.slice(0, 5).map(i => ({
      ...i,
      createdAt: safeIsoDate(i.createdAt),
      updatedAt: safeIsoDate(i.updatedAt)
    }));

    const serializedLaporan = recentLaporan.map(l => ({
      ...l,
      tanggal: safeIsoDate(l.tanggal),
      createdAt: safeIsoDate(l.createdAt),
      updatedAt: safeIsoDate(l.updatedAt)
    }));

    const serializedSurats = suratRequests.map(s => ({
      ...s,
      createdAt: safeIsoDate(s.createdAt),
      updatedAt: safeIsoDate(s.updatedAt)
    }));

    const serializedWarga = warga.map(w => ({
      id: w.id,
      nama: w.nama,
      nik: w.nik,
      tanggalLahir: safeIsoDate(w.tanggalLahir),
      jenisKelamin: w.jenisKelamin,
      golonganDarah: w.golonganDarah
    }));

    try {
      const logoSetting = await prisma.appSetting.findUnique({
        where: { key: "logo_url" },
      });
      if (logoSetting?.value) {
        initialLogo = logoSetting.value;
      }
    } catch { }

    return (
      <DashboardView
        userName={userName}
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
  } catch (criticalError: any) {
    if (criticalError?.digest?.startsWith?.("DYNAMIC_SERVER_USAGE") || criticalError?.message === "NEXT_REDIRECT") {
      throw criticalError;
    }
    console.error("Critical error rendering DashboardPage, serving fallback view:", criticalError);
    return (
      <DashboardView
        userName={userName}
        userRole={userRole}
        currentUserId={currentUserId}
        wargaCount={0}
        suratRequests={[]}
        saldoKas={0}
        totalPemasukan={0}
        totalPengeluaran={0}
        inventarisCount={0}
        recentKas={[]}
        recentInventaris={[]}
        recentLaporan={[]}
        demographics={{
          totalKK: 0,
          totalLaki: 0,
          totalPerempuan: 0,
          ageGroups: {
            balita: { m: 0, f: 0, t: 0 },
            anak: { m: 0, f: 0, t: 0 },
            remaja: { m: 0, f: 0, t: 0 },
            dewasa: { m: 0, f: 0, t: 0 },
            lansia: { m: 0, f: 0, t: 0 },
          },
          bloodGroups: {},
        }}
        wargaList={[]}
        logoUrl={initialLogo}
      />
    );
  }
}
