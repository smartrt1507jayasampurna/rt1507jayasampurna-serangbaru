import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { safeIsoDate } from "@/lib/date";
import { logSessionActivity } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const list = await prisma.iuranWarga.findMany({
      include: {
        pembayaran: {
          orderBy: [{ tahun: "asc" }, { bulan: "asc" }],
        },
      },
      orderBy: { namaWarga: "asc" },
    });

    const serialized = list.map((item) => ({
      ...item,
      createdAt: safeIsoDate(item.createdAt),
      updatedAt: safeIsoDate(item.updatedAt),
      pembayaran: item.pembayaran.map((p) => ({
        ...p,
        tanggalBayar: safeIsoDate(p.tanggalBayar),
        createdAt: safeIsoDate(p.createdAt),
      })),
    }));

    return NextResponse.json(serialized);
  } catch (error) {
    console.error("GET Iuran Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== "admin" && role !== "bendahara")) {
      return NextResponse.json(
        { error: "Forbidden: Hanya admin atau bendahara yang dapat menambah data iuran" },
        { status: 403 }
      );
    }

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

    const created = await prisma.iuranWarga.create({
      data: {
        namaWarga,
        noHp,
        nominal,
        keterangan,
      },
      include: {
        pembayaran: true,
      },
    });

    await logSessionActivity(session, {
      action: "CREATE_IURAN",
      module: "Iuran Warga",
      description: `Menambahkan warga wajib iuran: ${namaWarga} (Rp ${nominal.toLocaleString("id-ID")}/bulan)`,
    });

    return NextResponse.json({
      ...created,
      createdAt: safeIsoDate(created.createdAt),
      updatedAt: safeIsoDate(created.updatedAt),
      pembayaran: [],
    });
  } catch (error) {
    console.error("POST Iuran Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
