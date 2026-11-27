import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import InventarisView from "@/components/views/InventarisView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function InventarisPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";

  let items: any[] = [];
  try {
    const inventaris = await prisma.inventaris.findMany({
      orderBy: { nama: "asc" }
    });
    
    items = inventaris.map(item => ({
      ...item,
      createdAt: safeIsoDate(item.createdAt),
      updatedAt: safeIsoDate(item.updatedAt)
    }));
  } catch (error) {
    console.error("Error fetching inventaris data:", error);
  }

  return <InventarisView initialItems={items as any} userRole={role} />;
}
