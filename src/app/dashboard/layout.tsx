import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch (err: any) {
    if (err?.digest?.startsWith?.("DYNAMIC_SERVER_USAGE") || err?.message === "NEXT_REDIRECT") {
      throw err;
    }
    console.error("Error retrieving session in DashboardLayout:", err);
  }

  if (!session) {
    redirect("/login");
  }

  return (
    <DashboardClient session={session}>
      {children}
    </DashboardClient>
  );
}
