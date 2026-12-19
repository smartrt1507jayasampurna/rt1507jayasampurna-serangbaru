import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logSessionActivity } from "@/lib/activity-log";

export async function DELETE(_req: NextRequest, { params }: { params: any }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat menghapus transaksi kas" }, { status: 403 });
    }

    const { id } = await params;
    const deleted = await prisma.kasRT.delete({ where: { id } });
    await logSessionActivity(session, {
      action: "DELETE_KAS",
      module: "Kas RT",
      description: `Menghapus transaksi kas "${deleted.keterangan}" (Rp ${Number(deleted.jumlah || 0).toLocaleString("id-ID")})`,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: any }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat mengubah transaksi kas" }, { status: 403 });
    }

    const { id } = await params;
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

    const updated = await prisma.kasRT.update({
      where: { id },
      data: {
        tanggal: parsedDate,
        keterangan,
        tipe,
        jumlah,
      },
    });
    await logSessionActivity(session, {
      action: "UPDATE_KAS",
      module: "Kas RT",
      description: `${isBackdate ? "[Backdate] " : ""}Mengubah transaksi kas "${updated.keterangan}" (${parsedDate.toLocaleDateString("id-ID")}) menjadi Rp ${Number(updated.jumlah || 0).toLocaleString("id-ID")}`,
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
