import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import DokumentasiView from "@/components/views/DokumentasiView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function DokumentasiPage() {
  let session: any = null;
  let parsed: any[] = [];
  try {
    session = await getServerSession(authOptions);
    const surats = await prisma.suratRequest.findMany({ orderBy: { createdAt: "desc" } });
    parsed = surats.map(s => {
      let formData = {};
      try {
        formData = JSON.parse(s.formData);
      } catch (e) {
        console.error("Parse error for surat ID:", s.id);
      }
      return {
        ...s,
        formData,
        createdAt: safeIsoDate(s.createdAt),
        updatedAt: safeIsoDate(s.updatedAt),
      };
    });
  } catch (err: any) {
    if (err?.digest?.startsWith?.("DYNAMIC_SERVER_USAGE") || err?.message === "NEXT_REDIRECT") {
      throw err;
    }
    console.error("Error fetching dokumentasi surat:", err);
  }
  const role = (session?.user as { role?: string })?.role || "warga";
  const userName = session?.user?.name || "";
  const currentUserId = (session?.user as any)?.id || session?.user?.name || "";

  return <DokumentasiView initialSurats={parsed as any} userRole={role} userName={userName} currentUserId={currentUserId} />;
}
