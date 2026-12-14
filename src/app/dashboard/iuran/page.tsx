import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import IuranView from "@/components/views/IuranView";
import { safeIsoDate } from "@/lib/date";
import { getServerIdentity } from "@/lib/identity";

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

  const identity = await getServerIdentity();

  try {
    const [iuranList, wargaList] = await Promise.all([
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
