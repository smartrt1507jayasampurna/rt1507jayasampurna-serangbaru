import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logSessionActivity } from "@/lib/activity-log";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any)?.role;
  const userName = session.user?.name;
  const { id } = await params;

  try {
    const existing = await prisma.laporan.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
    }

    // Role check: Only admin or the report author can modify
    if (role !== "admin" && existing.pelapor !== userName) {
      return NextResponse.json({ error: "Forbidden: Anda tidak berhak mengubah laporan ini" }, { status: 403 });
    }

    const body = await req.json();

    // If warga, restrict updating status (only admin can change status)
    const dataToUpdate: any = {};
    if (role === "admin") {
      if (body.status !== undefined) dataToUpdate.status = body.status;
      if (body.tanggapan !== undefined) dataToUpdate.tanggapan = body.tanggapan;
    }

    if (body.kategori !== undefined) dataToUpdate.kategori = body.kategori;
    if (body.deskripsi !== undefined) dataToUpdate.deskripsi = body.deskripsi;
    if (body.isiLaporan !== undefined) dataToUpdate.isiLaporan = body.isiLaporan;
    if (body.buktiUrl !== undefined) dataToUpdate.buktiUrl = Array.isArray(body.buktiUrl) ? JSON.stringify(body.buktiUrl) : body.buktiUrl;

    const laporan = await prisma.laporan.update({
      where: { id },
      data: dataToUpdate,
    });
    await logSessionActivity(session, {
      action: "UPDATE_LAPORAN",
      module: "Laporan",
      description: `Memperbarui laporan ${laporan.pelapor} (${laporan.kategori}) - Status: ${laporan.status}`,
    });
    return NextResponse.json(laporan);
  } catch (error) {
    console.error("PUT Laporan Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any)?.role;
  const userName = session.user?.name;
  const { id } = await params;

  try {
    const existing = await prisma.laporan.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
    }

    // Only admin or the creator can delete
    if (role !== "admin" && existing.pelapor !== userName) {
      return NextResponse.json({ error: "Forbidden: Anda tidak berhak menghapus laporan ini" }, { status: 403 });
    }

    await prisma.laporan.delete({ where: { id } });
    await logSessionActivity(session, {
      action: "DELETE_LAPORAN",
      module: "Laporan",
      description: `Menghapus laporan warga (${existing.kategori} - ${existing.pelapor})`,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE Laporan Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
