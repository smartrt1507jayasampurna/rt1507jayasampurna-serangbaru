import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { safeIsoDate } from "@/lib/date";
import { logSessionActivity } from "@/lib/activity-log";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== "admin" && role !== "bendahara")) {
      return NextResponse.json(
        { error: "Forbidden: Hanya admin atau bendahara yang dapat mencatat pembayaran iuran" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { iuranWargaId, tahun, bulan, nominal } = body;

    if (!iuranWargaId || !tahun || !bulan || bulan < 1 || bulan > 12) {
      return NextResponse.json(
        { error: "Parameter iuranWargaId, tahun, dan bulan (1-12) wajib valid" },
        { status: 400 }
      );
    }

    const warga = await prisma.iuranWarga.findUnique({
      where: { id: iuranWargaId },
    });
    if (!warga) {
      return NextResponse.json({ error: "Data warga iuran tidak ditemukan" }, { status: 404 });
    }

    const existing = await prisma.iuranPembayaran.findUnique({
      where: {
        iuranWargaId_tahun_bulan: {
          iuranWargaId,
          tahun: Number(tahun),
          bulan: Number(bulan),
        },
      },
    });

    if (existing) {
      await prisma.iuranPembayaran.delete({
        where: { id: existing.id },
      });
      await logSessionActivity(session, {
        action: "TOGGLE_IURAN",
        module: "Iuran Warga",
        description: `Membatalkan tanda lunas iuran ${warga.namaWarga} (Bulan ${bulan}/${tahun})`,
      });
      return NextResponse.json({ paid: false, deletedId: existing.id });
    } else {
      const payment = await prisma.iuranPembayaran.create({
        data: {
          iuranWargaId,
          tahun: Number(tahun),
          bulan: Number(bulan),
          nominal: nominal !== undefined ? Number(nominal) : warga.nominal,
          tanggalBayar: new Date(),
        },
      });
      await logSessionActivity(session, {
        action: "TOGGLE_IURAN",
        module: "Iuran Warga",
        description: `Menandai lunas iuran ${warga.namaWarga} (Bulan ${bulan}/${tahun}, Rp ${Number(payment.nominal).toLocaleString("id-ID")})`,
      });
      return NextResponse.json({
        paid: true,
        payment: {
          ...payment,
          tanggalBayar: safeIsoDate(payment.tanggalBayar),
          createdAt: safeIsoDate(payment.createdAt),
        },
      });
    }
  } catch (error) {
    console.error("POST Iuran Toggle Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
