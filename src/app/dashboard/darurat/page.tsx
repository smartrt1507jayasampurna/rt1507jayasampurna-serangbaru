import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DaruratView from "@/components/views/DaruratView";

export default async function DaruratPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";

  const alerts = await prisma.panicAlert.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const serializedAlerts = alerts.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  }));

  return <DaruratView initialAlerts={serializedAlerts} userRole={role} />;
}

