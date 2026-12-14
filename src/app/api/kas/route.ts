import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logSessionActivity } from "@/lib/activity-log";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const kas = await prisma.kasRT.findMany({ orderBy: { tanggal: "desc" } });
    return NextResponse.json(kas);
  } catch (error) {
    console.error("GET Kas Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== "admin" && role !== "bendahara")) {
      return NextResponse.json({ error: "Forbidden: Hanya admin atau bendahara yang dapat menambah transaksi kas" }, { status: 403 });
    }
    const body = await req.json();
    const kas = await prisma.kasRT.create({
      data: { ...body, tanggal: new Date(body.tanggal) },
    });
    await logSessionActivity(session, {
      action: "CREATE_KAS",
      module: "Kas RT",
      description: `Menambah transaksi ${kas.tipe} "${kas.keterangan}" sebesar Rp ${Number(kas.jumlah || 0).toLocaleString("id-ID")}`,
    });
    return NextResponse.json(kas);
  } catch (error) {
    console.error("POST Kas Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
