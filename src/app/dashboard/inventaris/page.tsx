import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import InventarisView from "@/components/views/InventarisView";

export const dynamic = "force-dynamic";

export default async function InventarisPage() {
  const session = await getServerSession(authOptions);
  const inventaris = await prisma.inventaris.findMany({
    orderBy: { nama: "asc" }
  });
  const role = (session?.user as { role?: string })?.role || "warga";
  
  const items = inventaris.map(item => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString()
  }));

  return <InventarisView initialItems={items as any} userRole={role} />;
}
