import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import KasView from "@/components/views/KasView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function KasPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";

  let serializedKas: any[] = [];
  try {
    const kas = await prisma.kasRT.findMany({ orderBy: { tanggal: "desc" } });
    serializedKas = kas.map(k => ({
      ...k,
      tanggal: safeIsoDate(k.tanggal),
      createdAt: safeIsoDate(k.createdAt)
    }));
  } catch (error) {
    console.error("Error fetching kas data:", error);
  }

  return <KasView initialKas={serializedKas} userRole={role} />;
}
