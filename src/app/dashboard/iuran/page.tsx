import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import IuranView from "@/components/views/IuranView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function IuranPage() {
  let session: any = null;
  try {
    session = await getServerSession(authOptions);
  } catch (err: any) {
    if (err?.digest?.startsWith?.("DYNAMIC_SERVER_USAGE") || err?.message === "NEXT_REDIRECT") {
      throw err;
    }
    console.error("IuranPage session error:", err);
  }

  const role = (session?.user as { role?: string })?.role || "warga";

  let serializedIuran: any[] = [];
  let wargaOptions: any[] = [];

  const isRt11 =
    (process.env.NEXT_PUBLIC_RT_NAME && process.env.NEXT_PUBLIC_RT_NAME.includes("11")) ||
    (process.env.NEXT_PUBLIC_LOGO_URL && process.env.NEXT_PUBLIC_LOGO_URL.includes("11")) ||
    (process.env.VERCEL_PROJECT_NAME && process.env.VERCEL_PROJECT_NAME.includes("11")) ||
    (process.env.NEXTAUTH_URL && process.env.NEXTAUTH_URL.includes("11")) ||
    (process.env.VERCEL_URL && process.env.VERCEL_URL.includes("11"));

  let identity = {
    rt_name: process.env.NEXT_PUBLIC_RT_NAME || (isRt11 ? "RT 11" : "RT 04"),
    rw_name: process.env.NEXT_PUBLIC_RW_NAME || (isRt11 ? "RW 16" : "RW 016"),
    wilayah_name: process.env.NEXT_PUBLIC_WILAYAH_NAME || (isRt11 ? "Margahayu Bekasi" : "MARGAHAYU"),
  };

  try {
    const [iuranList, wargaList, settings] = await Promise.all([
      prisma.iuranWarga.findMany({
        include: {
          pembayaran: {
            orderBy: [{ tahun: "asc" }, { bulan: "asc" }],
          },
        },
        orderBy: { namaWarga: "asc" },
      }),
      prisma.warga.findMany({
        select: { id: true, nama: true, noHp: true, alamat: true },
        orderBy: { nama: "asc" },
      }),
      prisma.appSetting.findMany({
        where: { key: { in: ["rt_name", "rw_name", "wilayah_name"] } },
      }),
    ]);

    serializedIuran = iuranList.map((item) => ({
      ...item,
      createdAt: safeIsoDate(item.createdAt),
      updatedAt: safeIsoDate(item.updatedAt),
      pembayaran: item.pembayaran.map((p) => ({
        ...p,
        tanggalBayar: safeIsoDate(p.tanggalBayar),
        createdAt: safeIsoDate(p.createdAt),
      })),
    }));

    wargaOptions = wargaList;
    settings.forEach((s) => {
      if (s.key === "rt_name" && s.value) identity.rt_name = s.value;
      if (s.key === "rw_name" && s.value) identity.rw_name = s.value;
      if (s.key === "wilayah_name" && s.value) identity.wilayah_name = s.value;
    });
  } catch (error) {
    console.error("Error fetching IuranPage data:", error);
  }

  return (
    <IuranView
      initialIuran={serializedIuran}
      wargaOptions={wargaOptions}
      userRole={role}
      identity={identity}
    />
  );
}
