import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSessionActivity } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const laporan = await prisma.laporan.findMany({
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(laporan);
  } catch (error) {
    console.error("GET Laporan Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { pelapor, kategori, deskripsi, isiLaporan, buktiUrl } = body;
    
    const finalPelapor = pelapor || session.user?.name || "Anonim";
    const finalBuktiUrl = Array.isArray(buktiUrl) ? JSON.stringify(buktiUrl) : (buktiUrl || "[]");

    const newLaporan = await prisma.laporan.create({
      data: {
        pelapor: finalPelapor,
        kategori: kategori || "Lainnya",
        deskripsi: deskripsi || "",
        isiLaporan: isiLaporan || "",
        buktiUrl: finalBuktiUrl,
        status: "Baru",
        tanggal: new Date(),
      }
    });

    await logSessionActivity(session, {
      action: "CREATE_LAPORAN",
      module: "Laporan",
      description: `Membuat laporan warga (${newLaporan.kategori}) oleh ${finalPelapor}`,
    });

    return NextResponse.json(newLaporan);
  } catch (error) {
    console.error("POST Laporan Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
