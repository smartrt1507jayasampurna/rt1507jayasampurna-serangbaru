import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getActivityLogs } from "@/lib/activity-log";
import ActivityLogView from "@/components/views/ActivityLogView";

export const dynamic = "force-dynamic";

export default async function ActivityLogPage() {
  let session: { user?: { role?: string } } | null = null;
  try {
    session = (await getServerSession(authOptions)) as { user?: { role?: string } } | null;
  } catch (err: unknown) {
    const e = err as { digest?: string; message?: string };
    if (e?.digest?.startsWith?.("DYNAMIC_SERVER_USAGE") || e?.message === "NEXT_REDIRECT") {
      throw err;
    }
  }

  if (!session || session.user?.role !== "admin") {
    redirect("/dashboard");
  }

  let initialLogs: Awaited<ReturnType<typeof getActivityLogs>> = [];
  try {
    initialLogs = await getActivityLogs(300);
  } catch (err) {
    console.error("Failed loading ActivityLogPage:", err);
  }

  return <ActivityLogView initialLogs={initialLogs} />;
}
