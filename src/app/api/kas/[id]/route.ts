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
    const updated = await prisma.kasRT.update({
      where: { id },
      data: { ...body, tanggal: new Date(body.tanggal) },
    });
    await logSessionActivity(session, {
      action: "UPDATE_KAS",
      module: "Kas RT",
      description: `Mengubah transaksi kas "${updated.keterangan}" menjadi Rp ${Number(updated.jumlah || 0).toLocaleString("id-ID")}`,
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
