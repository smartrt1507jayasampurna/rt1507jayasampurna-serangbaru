import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getActivityLogs, clearActivityLogs } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as { role?: string })?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat mengakses log aktivitas" }, { status: 403 });
    }

    const logs = await getActivityLogs(500);
    return NextResponse.json(logs);
  } catch (error) {
    console.error("GET /api/logs error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as { role?: string })?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await clearActivityLogs();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/logs error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
