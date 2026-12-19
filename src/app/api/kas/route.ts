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
    const rawDate = String(body.tanggal || "").trim();
    const dateOnlyMatch = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);
    const parsedDate = dateOnlyMatch
      ? new Date(`${dateOnlyMatch[1]}T12:00:00.000Z`)
      : new Date(rawDate);

    if (!rawDate || isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: "Tanggal transaksi tidak valid" }, { status: 400 });
    }

    const jumlah = Number(body.jumlah);
    if (isNaN(jumlah) || jumlah <= 0) {
      return NextResponse.json({ error: "Nominal jumlah harus lebih dari 0" }, { status: 400 });
    }

    const tipe = body.tipe === "pengeluaran" ? "pengeluaran" : "pemasukan";
    const keterangan = String(body.keterangan || "").trim() || "Transaksi Kas RT";
    const isBackdate = parsedDate.getUTCFullYear() < new Date().getUTCFullYear();

    const kas = await prisma.kasRT.create({
      data: {
        tanggal: parsedDate,
        keterangan,
        tipe,
        jumlah,
        ...(body.buktiFoto ? { buktiFoto: String(body.buktiFoto) } : {}),
      },
    });
    await logSessionActivity(session, {
      action: "CREATE_KAS",
      module: "Kas RT",
      description: `${isBackdate ? "[Backdate] " : ""}Menambah transaksi ${kas.tipe} "${kas.keterangan}" (${parsedDate.toLocaleDateString("id-ID")}) sebesar Rp ${Number(kas.jumlah || 0).toLocaleString("id-ID")}`,
    });
    return NextResponse.json(kas);
  } catch (error) {
    console.error("POST Kas Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
