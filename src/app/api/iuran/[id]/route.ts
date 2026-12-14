import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { safeIsoDate } from "@/lib/date";
import { logSessionActivity } from "@/lib/activity-log";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as { role?: string })?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Hanya admin yang dapat mengubah data iuran" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const namaWarga = String(body.namaWarga || "").trim();
    const noHp = String(body.noHp || "").trim();
    const nominal = Number(body.nominal) || 0;
    const keterangan = body.keterangan ? String(body.keterangan).trim() : null;

    if (!namaWarga || nominal <= 0) {
      return NextResponse.json(
        { error: "Nama warga dan nominal iuran harus diisi dengan benar" },
        { status: 400 }
      );
    }

    const updated = await prisma.iuranWarga.update({
      where: { id },
      data: {
        namaWarga,
        noHp,
        nominal,
        keterangan,
      },
      include: {
        pembayaran: {
          orderBy: [{ tahun: "asc" }, { bulan: "asc" }],
        },
      },
    });

    await logSessionActivity(session, {
      action: "UPDATE_IURAN",
      module: "Iuran Warga",
      description: `Mengubah data wajib iuran ${updated.namaWarga} (Rp ${nominal.toLocaleString("id-ID")}/bulan)`,
    });

    return NextResponse.json({
      ...updated,
      createdAt: safeIsoDate(updated.createdAt),
      updatedAt: safeIsoDate(updated.updatedAt),
      pembayaran: updated.pembayaran.map((p) => ({
        ...p,
        tanggalBayar: safeIsoDate(p.tanggalBayar),
        createdAt: safeIsoDate(p.createdAt),
      })),
    });
  } catch (error) {
    console.error("PUT Iuran Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as { role?: string })?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Hanya admin yang dapat menghapus data iuran" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const deleted = await prisma.iuranWarga.delete({
      where: { id },
    });

    await logSessionActivity(session, {
      action: "DELETE_IURAN",
      module: "Iuran Warga",
      description: `Menghapus data wajib iuran ${deleted.namaWarga}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE Iuran Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
