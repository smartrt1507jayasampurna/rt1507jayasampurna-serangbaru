import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SuratView from "@/components/views/SuratView";

export default async function SuratPage() {
  await getServerSession(authOptions);

  return <SuratView />;
}
