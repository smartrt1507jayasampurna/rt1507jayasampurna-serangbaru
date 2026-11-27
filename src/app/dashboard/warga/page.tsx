import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import WargaView from "@/components/views/WargaView";
import { safeIsoDate, safeIsoDateNullable } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function WargaPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";
  
  let serializedWarga: any[] = [];
  try {
    const warga = await prisma.warga.findMany({
      include: {
        kartuKeluarga: true
      },
      orderBy: {
        nama: "asc"
      }
    });

    serializedWarga = warga.map((w) => ({ 
      ...w, 
      tanggalLahir: safeIsoDate(w.tanggalLahir),
      tanggalPerkawinan: safeIsoDateNullable(w.tanggalPerkawinan),
      createdAt: safeIsoDate(w.createdAt), 
      updatedAt: safeIsoDate(w.updatedAt),
      kartuKeluarga: w.kartuKeluarga ? {
        ...w.kartuKeluarga,
        createdAt: safeIsoDate(w.kartuKeluarga.createdAt),
        updatedAt: safeIsoDate(w.kartuKeluarga.updatedAt)
      } : null
    }));
  } catch (error) {
    console.error("Error fetching warga data:", error);
  }

  return <WargaView initialWarga={serializedWarga as any} userRole={role} />;
}
