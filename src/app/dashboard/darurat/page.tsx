import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DaruratView from "@/components/views/DaruratView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function DaruratPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";

  let serializedAlerts: any[] = [];
  try {
    const alerts = await prisma.panicAlert.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    serializedAlerts = alerts.map((a) => ({
      ...a,
      createdAt: safeIsoDate(a.createdAt),
    }));
  } catch (error) {
    console.error("Error fetching alerts in DaruratPage:", error);
  }

  return <DaruratView initialAlerts={serializedAlerts} userRole={role} />;
}
