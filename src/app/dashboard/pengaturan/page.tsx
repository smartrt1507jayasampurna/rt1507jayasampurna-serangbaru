import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PengaturanView from "@/components/views/PengaturanView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function PengaturanPage() {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as any)?.role !== "admin") {
    redirect("/dashboard");
  }

  let users: any[] = [];
  try {
    users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      }
    });
  } catch (error) {
    console.error("Error fetching users in PengaturanPage:", error);
  }

  const serializedUsers = users.map(u => ({
    ...u,
    createdAt: safeIsoDate(u.createdAt)
  }));

  return (
    <div className="p-8 pb-20">
      <PengaturanView initialUsers={serializedUsers} />
    </div>
  );
}
