import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { safeIsoDate } from "@/lib/date";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Hanya admin/bendahara yang dapat mencatat pembayaran iuran" },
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
