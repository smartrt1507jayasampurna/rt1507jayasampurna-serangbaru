import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import WargaView from "@/components/views/WargaView";

export const dynamic = "force-dynamic";

export default async function WargaPage() {
  const session = await getServerSession(authOptions);
  
  const warga = await prisma.warga.findMany({
    include: {
      kartuKeluarga: true
    },
    orderBy: {
      nama: "asc"
    }
  });

  const role = (session?.user as { role?: string })?.role || "warga";

  const serializedWarga = warga.map((w) => ({ 
    ...w, 
    tanggalLahir: w.tanggalLahir.toISOString(),
    tanggalPerkawinan: w.tanggalPerkawinan ? w.tanggalPerkawinan.toISOString() : null,
    createdAt: w.createdAt.toISOString(), 
    updatedAt: w.updatedAt.toISOString(),
    kartuKeluarga: w.kartuKeluarga ? {
      ...w.kartuKeluarga,
      createdAt: w.kartuKeluarga.createdAt.toISOString(),
      updatedAt: w.kartuKeluarga.updatedAt.toISOString()
    } : null
  }));

  return <WargaView initialWarga={serializedWarga as any} userRole={role} />;
}
