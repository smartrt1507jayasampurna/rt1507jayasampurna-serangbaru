import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { logSessionActivity } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const role = (session.user as any).role;
    const userId = (session.user as any).id;
    const userName = (session.user as any).name;

    let surats;
    if (role === "admin") {
      surats = await prisma.suratRequest.findMany({ orderBy: { createdAt: "desc" } });
    } else {
      surats = await prisma.suratRequest.findMany({
        where: {
          OR: [
            { userId: userId },
            { pemohon: { contains: userName || "" } }
          ]
        },
        orderBy: { createdAt: "desc" }
      });
    }

    return NextResponse.json(surats);
  } catch (error) {
    console.error("GET Surat Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const surat = await prisma.suratRequest.create({
      data: {
        type: body.type,
        status: "Sedang di Proses",
        pemohon: body.pemohon,
        userId: (session.user as any).id || (session.user as any).name,
        tanggal: body.tanggal || new Date().toLocaleDateString("id-ID"),
        waktu: body.waktu || new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
        formData: JSON.stringify(body.formData),
      },
    });
    await logSessionActivity(session, {
      action: "CREATE_SURAT",
      module: "Layanan Surat",
      description: `Mengajukan ${surat.type} atas nama ${surat.pemohon}`,
    });

    revalidatePath("/dashboard/surat/dokumentasi");
    revalidatePath("/dashboard");
    return NextResponse.json(surat);
  } catch (error) {
    console.error("POST Surat Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
