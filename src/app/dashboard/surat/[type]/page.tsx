import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SuratView from "@/components/views/SuratView";
import { redirect } from "next/navigation";

export default async function SpecificSuratPage({ params }: { params: Promise<{ type: string }> }) {
  await getServerSession(authOptions);
  
  const { type } = await params;
  const validTypes = ["pengantar", "domisili", "usaha", "pindah", "kematian", "tidak-mampu", "nikah"];
  if (!validTypes.includes(type)) {
    redirect("/dashboard/surat");
  }

  return <SuratView initialType={type} />;
}
