import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import LaporanView from "@/components/views/LaporanView";

export const dynamic = "force-dynamic";

export default async function LaporanPage() {
  const session = await getServerSession(authOptions);
  const laporan = await prisma.laporan.findMany({
    orderBy: { createdAt: "desc" }
  });
  const role = (session?.user as { role?: string })?.role || "warga";
  
  const serializedLaporan = laporan.map(l => ({
    ...l,
    tanggal: l.tanggal.toISOString(),
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
    isiLaporan: l.isiLaporan ?? "",
    buktiUrl: l.buktiUrl ?? "[]",
  }));

  return <LaporanView initialLaporan={serializedLaporan as any} userRole={role} />;
}
