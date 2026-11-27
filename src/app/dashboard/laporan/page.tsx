import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import LaporanView from "@/components/views/LaporanView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function LaporanPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";

  let serializedLaporan: any[] = [];
  try {
    const laporan = await prisma.laporan.findMany({
      orderBy: { createdAt: "desc" }
    });
    
    serializedLaporan = laporan.map(l => ({
      ...l,
      tanggal: safeIsoDate(l.tanggal),
      createdAt: safeIsoDate(l.createdAt),
      updatedAt: safeIsoDate(l.updatedAt),
      isiLaporan: l.isiLaporan ?? "",
      buktiUrl: l.buktiUrl ?? "[]",
    }));
  } catch (error) {
    console.error("Error fetching laporan data:", error);
  }

  return <LaporanView initialLaporan={serializedLaporan as any} userRole={role} />;
}
