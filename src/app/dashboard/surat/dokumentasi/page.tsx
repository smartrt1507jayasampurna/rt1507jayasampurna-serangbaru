import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DokumentasiView from "@/components/views/DokumentasiView";

export const dynamic = "force-dynamic";

export default async function DokumentasiPage() {
  const session = await getServerSession(authOptions);
  const surats = await prisma.suratRequest.findMany({ orderBy: { createdAt: "desc" } });
  const role = (session?.user as { role?: string })?.role || "warga";
  const userName = session?.user?.name || "";
  const currentUserId = (session?.user as any)?.id || session?.user?.name || "";
  
  const parsed = surats.map(s => {
    let formData = {};
    try {
      formData = JSON.parse(s.formData);
    } catch (e) {
      console.error("Parse error for surat ID:", s.id);
    }
    return { ...s, formData };
  });

  console.log("DEBUG: DokumentasiPage", { 
    count: parsed.length, 
    role, 
    currentUserId,
    firstSuratUserId: parsed[0]?.userId 
  });

  return <DokumentasiView initialSurats={parsed as any} userRole={role} userName={userName} currentUserId={currentUserId} />;
}
