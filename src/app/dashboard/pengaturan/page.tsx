import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PengaturanView from "@/components/views/PengaturanView";

export default async function PengaturanPage() {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as any)?.role !== "admin") {
    redirect("/dashboard");
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      createdAt: true,
    }
  });

  return (
    <div className="p-8 pb-20">
      <PengaturanView initialUsers={users.map(u => ({ ...u, createdAt: u.createdAt.toISOString() }))} />
    </div>
  );
}
