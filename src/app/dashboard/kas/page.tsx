import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import KasView from "@/components/views/KasView";

export default async function KasPage() {
  const session = await getServerSession(authOptions);
  const kas = await prisma.kasRT.findMany({ orderBy: { tanggal: "desc" } });
  const role = (session?.user as { role?: string })?.role || "warga";
  const serializedKas = kas.map(k => ({ ...k, tanggal: k.tanggal.toISOString(), createdAt: k.createdAt.toISOString() }));
  return <KasView initialKas={serializedKas} userRole={role} />;
}
